import os
import base64
from flask import Flask, jsonify, request,send_from_directory
import whisper
from docx import Document
import tempfile
from flask_cors import CORS
from io import BytesIO
import requests
from dotenv import load_dotenv
from google import genai

load_dotenv()
app=Flask(__name__)
CORS(app)

BASE_DIR=os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.abspath(
    os.path.join(BASE_DIR,"../frontend/dist")
)
UPLOAD_FOLDER=os.path.join(BASE_DIR,"uploads")
os.makedirs(UPLOAD_FOLDER,exist_ok=True)

app.config["MAX_CONTENT_LENGTH"]=50*1024*1024

#install model 
print("Loading Whisper model...")
model=whisper.load_model("base.en") #large (for hindi or other languages)
print("Whisper Model installed succesfully")

#audio intake lega

@app.route("/api/transcribe", methods=["POST"])
def transcribe():
    if "audio" not in request.files:
        return jsonify({"error": "No audio file received"}), 400

    audio = request.files["audio"]
    
    if audio.filename == "":
        return jsonify({"error": "No file selected"}), 400
    
    temp_path = None

    fileName=request.form.get("filename","Transcript")
    extension=request.form.get("extension","txt").lower()

    allowed_extensions=["txt","docx","pdf"]

    if extension not in allowed_extensions:
        return jsonify({"error": "Unsupported file format"}),400

    if not fileName:
        fileName="Transcript"
    try:
        suffix = os.path.splitext(audio.filename)[1]

        with tempfile.NamedTemporaryFile(
            suffix=suffix, delete=False
        ) as temp:
            audio.save(temp)
            temp_path = temp.name

        # Whisper transcription
        result = model.transcribe(temp_path)
        transcription = result["text"]

        output = BytesIO()

        if extension =="txt":
            output.write(transcription.encode("utf-8"))

        elif extension=="docx":
            document =Document()
            document.add_heading("Speech to Notes",0)
            document.add_paragraph(transcription)
            document.save(output)

        elif extension == "pdf":
            from reportlab.platypus import(SimpleDocTemplate,Paragraph,Spacer)
            from reportlab.lib.styles import getSampleStyleSheet
            from reportlab.lib.units import inch

            pdf= SimpleDocTemplate(
                output,rightMargin=inch,leftMargin=inch
            )
            styles=getSampleStyleSheet()

            story = [
                Paragraph("Speech to Notes",styles["Title"]),
                Spacer(1,20),Paragraph(
                    transcription.replace("&","&amp;")
                    .replace("<","&lt;")
                    .replace(">", "&gt;")
                    .replace("\n","<br/>"),
                    styles["Normal"]
                )
            ]
            pdf.build(story)
        
        output.seek(0)
        document_base64 =base64.b64encode(
            output.getvalue()
        ).decode("utf-8")
        print("Audio transcription completed successfully!")

        return jsonify({
            "transcription": transcription,
            "document": document_base64,
            "fileName": fileName,
            "extension":extension
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

#Server side code hai yeh
@app.route("/",defaults={"path":""})
@app.route("/<path:path>")
def home(path):
    file_path=os.path.join(FRONTEND_DIR,path)

    if file_path and os.path.isfile(file_path):
        return send_from_directory(FRONTEND_DIR,path)

    return send_from_directory(FRONTEND_DIR,"index.html")

@app.route("/api/summarize",methods=["POST"])
def summarize():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Invalid JSON request"}), 400

    transcript = data.get("transcript", "").strip()

    if not transcript:
        return jsonify({"error": "Transcript cannot be empty"}), 400

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        return jsonify({"error": "Gemini API key is not configured"}), 500

    SYSTEM_PROMPT = """
    You are an intelligent AI note-taking assistant.

    Summarize the provided transcript.

    Follow these instructions:
    1. Identify the main topic.
    2. Extract important concepts and information.
    3. Organize the summary using meaningful headings.
    4. Use bullet points wherever appropriate.
    5. Preserve technical terminology, definitions and important facts.
    6. Remove filler words and unnecessary repetition.
    7. Do not introduce information that is not present in the transcript.
    8. If the transcript is unclear, do not invent missing information.

    Format your response in html.
    """

    try:
        client = genai.Client(api_key=api_key)

        response = client.models.generate_content(
            model="gemini-3.8-flash",
            contents=f"""
            {SYSTEM_PROMPT}

            TRANSCRIPT:
            {transcript}
            """
        )

        summary = response.text

        if not summary:
            raise ValueError("Gemini returned an empty summary")

        return jsonify({"summary": summary})

    except Exception as e:
        import traceback
        traceback.print_exc()

        return jsonify({
            "error": "Gemini summarization failed",
            "details": str(e)
        }), 500


if __name__=="__main__":
    app.run(debug=True,port=5000)