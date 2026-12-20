# 🎙️ VerbatimAI – AI-Powered Speech-to-Text & Note Taking

**VerbatimAI** is an AI-powered speech-to-text application that converts audio recordings into editable text transcripts. It allows users to upload existing audio files or record audio directly through their microphone and transform spoken content into written notes.

Built using React, Flask, and OpenAI Whisper, VerbatimAI aims to make transcription and note-taking faster, simpler, and more accessible.

---

## ✨ Features

- **Audio-to-Text Transcription:** Convert audio recordings into text using OpenAI Whisper.
- **Live Audio Recording:** Record audio directly through your browser's microphone.
- **Audio File Upload:** Upload existing audio files for transcription.
- **Editable Transcripts:** View and edit generated transcripts.
- **Text Formatting:** Format transcripts using bold, italic, underline, and list options.
- **Download Transcripts:** Export your transcriptions in supported document formats.
- **AI-Powered Summarization:** Generate concise summaries of lengthy transcripts using an AI language model.
- **Simple User Interface:** A clean dashboard with navigation and dedicated workspaces.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Vite | Frontend development and build tool |
| Python | Backend programming |
| Flask | Backend API and request handling |
| OpenAI Whisper | Speech recognition and transcription |
| FFmpeg | Audio processing and format handling |
| python-docx | Generating downloadable Word documents |
| Hugging Face / Gemini | AI-powered summarization (depending on configured provider) |
| CSS | Application styling |

---

## 📸 Application Workflow

1. Open VerbatimAI in your browser.
2. Upload an existing audio file or start recording through your microphone.
3. Submit the audio for transcription.
4. Wait for the Whisper model to process the audio.
5. View and edit the generated transcript.
6. Format and download your transcript.
7. Use the summarization feature to generate concise notes from the transcript.

---

## 📋 Prerequisites

Before installing VerbatimAI, make sure you have the following installed:

- **Git** – To clone the repository.
- **Node.js and npm** – To run the React frontend.
- **Python 3.10 or 3.11** – To run the Flask backend.
- **FFmpeg** – Required for audio processing by Whisper.
- **A working microphone** – Required for browser-based recording.

You can verify your installations using:

```bash
git --version
node --version
npm --version
python --version
ffmpeg -version
```

---

## 🚀 Installation and Setup

Follow these steps to run VerbatimAI locally.

### 1. Clone the Repository

```bash
git clone https://github.com/HarshitRinge89/VerbatimAI.git
```

Navigate to the project directory:

```bash
cd VerbatimAI
```

### 2. Set Up the Backend

Navigate to the backend directory:

```bash
cd BackEnd
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment.

**Windows (PowerShell):**

```powershell
.\venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

Install the required Python dependencies:

```bash
pip install -r requirements.txt
```

If the repository does not contain a `requirements.txt` file yet, install the required packages individually:

```bash
pip install flask flask-cors openai-whisper python-docx
```

Make sure FFmpeg is installed and accessible through your system PATH.

### 3. Configure the Backend

Ensure that the Whisper model is configured in your Flask application.

For example:

```python
import whisper

model = whisper.load_model("base.en")
```

**Note:** The `base.en` model is optimized for English transcription. For multilingual transcription, use a multilingual model such as `base` instead.

If you have enabled AI summarization using an external API, configure its API key using an environment variable. Never commit API keys or access tokens to GitHub.

### 4. Set Up the Frontend

Open a new terminal and navigate to the frontend directory:

```bash
cd FrontEnd
```

Install the Node.js dependencies:

```bash
npm install
```

### 5. Start the Application

**Start the Flask backend:**

From the backend directory, activate your virtual environment and run:

```bash
python app.py
```

The backend should start on:

```text
http://localhost:5000
```

**Start the React frontend:**

From the frontend directory, run:

```bash
npm run dev
```

Vite will provide a local development URL, usually:

```text
http://localhost:5173
```

Open the URL in your browser to start using VerbatimAI.

---

## 📁 Project Structure

The project is organized into separate frontend and backend components.

```text
VerbatimAI/
│
├── FrontEnd/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Content.jsx
│   │   │   ├── Transcript.jsx
│   │   │   └── recordUpload.jsx
│   │   │
│   │   ├── services/
│   │   │   └── ai.js
│   │   │
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── ...
│   │
│   ├── package.json
│   └── vite.config.js
│
├── BackEnd/
│   ├── app.py
│   ├── requirements.txt
│   └── ...
│
├── .gitignore
└── README.md
```

*Note: The directory structure above is illustrative. Adjust it to match the actual repository layout.*

---

## 🔌 Backend API

The Flask backend handles audio processing and communication with the frontend.

| Endpoint | Method | Description |
|---|---|---|
| `/api/transcribe` | POST | Accepts an audio file and returns its transcription. |
| `/api/summarize` | POST | Accepts transcript text and returns an AI-generated summary. |

### Transcription Request

The `/api/transcribe` endpoint accepts audio through a multipart form-data request.

Expected form field:

```text
audio: recording.webm
```

The backend processes the uploaded audio using Whisper and returns the generated transcript.

### Summarization Request

The `/api/summarize` endpoint accepts a JSON request:

```json
{
    "transcript": "Your transcribed text goes here."
}
```

The endpoint returns a generated summary.

---

## 🎧 Supported Audio Formats

Audio compatibility depends on the installed FFmpeg codecs and Whisper's supported input formats.

Common formats include:

- WAV
- MP3
- M4A
- WebM
- FLAC

---

## ⚠️ Troubleshooting

### 1. FFmpeg not found

If Whisper reports that FFmpeg is unavailable:

- Install FFmpeg.
- Add its `bin` directory to your system PATH.
- Restart your terminal.
- Verify the installation using:

```bash
ffmpeg -version
```

### 2. Microphone access denied

If browser recording does not work:

- Allow microphone permissions in your browser.
- Make sure your microphone is connected.
- Use localhost or HTTPS, since browser microphone access requires a secure context.

### 3. Backend connection errors

If the frontend cannot communicate with Flask:

- Make sure the backend is running.
- Verify that the API URL is correct.
- Check Flask CORS configuration.
- Check the browser console and Flask terminal for errors.

### 4. Transcription errors

If audio transcription fails:

- Verify that the uploaded audio file is valid.
- Check that FFmpeg is installed.
- Ensure the file does not exceed the configured upload size limit.
- Check the Flask terminal for error messages.

### 5. AI summarization errors

If summarization fails:

- Verify that the configured AI provider is available.
- Check your API key and environment variables.
- Check whether your API provider has sufficient usage credits.

---

## 🔮 Future Enhancements

Some potential improvements for VerbatimAI include:

- User authentication and personalized accounts.
- Persistent note storage and CRUD operations.
- Transcription history.
- Multilingual transcription support.
- Improved speaker identification.
- Better document export options.
- Cloud deployment and scalable audio processing.
- Enhanced AI-generated notes and summaries.

---

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome!

If you would like to contribute:

1. Fork this repository.
2. Create a new branch:

```bash
git checkout -b feature/your-feature-name
```

3. Make your changes.
4. Commit your changes:

```bash
git commit -m "Add: your feature description"
```

5. Push your branch:

```bash
git push origin feature/your-feature-name
```

6. Open a Pull Request.

---

## 👨‍💻 Authors

Developed as a collaborative academic project.

**Project:** VerbatimAI – AI-Powered Speech-to-Text & Note Taking

---

## 📄 License

This project is intended for educational and learning purposes.

If you plan to distribute or reuse the project, consider adding an appropriate open-source license.

---

⭐ If you find VerbatimAI useful, consider giving the repository a star!