# VerbatimAI

**AI-Powered Speech-to-Text & Note-Taking Application**

VerbatimAI is a web-based application that converts speech into editable text using OpenAI Whisper. It allows users to upload audio files or record audio directly through their browser, generate transcripts, format them, and download them as documents.

The project combines a React frontend with a Python Flask backend to provide a simple transcription and note-taking experience.

## Features

- **Audio Upload:** Upload existing audio files for transcription.
- **Live Recording:** Record audio directly using your browser's microphone.
- **AI Transcription:** Convert speech into text using OpenAI Whisper.
- **Editable Transcripts:** Edit and format generated text using the built-in editor.
- **Text Formatting:** Apply bold, italic, underline, and list formatting.
- **Document Export:** Download transcripts in supported formats such as TXT, DOCX, and PDF.
- **AI Summarization:** Generate concise notes from transcripts when the summarization provider is configured.
- **Automated Setup:** Install project dependencies using a PowerShell script.
- **One-Command Launch:** Start the frontend and backend using a single script.

## Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Vite | Frontend development server |
| Python | Backend programming |
| Flask | REST API and backend processing |
| OpenAI Whisper | Speech recognition and transcription |
| FFmpeg | Audio decoding and processing |
| python-docx | Word document generation |
| HTML, CSS, JavaScript | Interface development |
| PowerShell | Automated installation and application startup |

## Prerequisites

Before installing VerbatimAI, make sure the following software is installed on your system:

- **Python 3.10 or 3.11** – Recommended for backend dependency compatibility.
- **Node.js and npm** – Required for the React frontend.
- **FFmpeg** – Required for audio processing.
- **Git** – Required to clone the repository.
- **PowerShell** – Required to run the setup and launch scripts.
- **A microphone** – Required for live audio recording.

### Verify prerequisites

Open PowerShell and run:

```powershell
python --version
node --version
npm --version
ffmpeg -version
git --version
```

If any command is not recognized, install the corresponding software and ensure it is available in your system's PATH.

## Installation

### Step 1: Clone the repository

```powershell
git clone https://github.com/HarshitRinge89/VerbatimAI.git
cd VerbatimAI
```

### Step 2: Run the automated setup

```powershell
.\setup.ps1
```

The setup script automatically:

- Creates a Python virtual environment.
- Installs backend dependencies from `requirements.txt`.
- Installs frontend dependencies using npm.

You only need to run this script during the initial installation or when project dependencies change.

### Step 3: Launch VerbatimAI

```powershell
.\launch.ps1
```
The launch script starts the Flask backend and React frontend in separate PowerShell windows.
Once both servers are running, open the frontend URL displayed in the terminal.
Open : http://localhost:5000
If Vite selects a different port, use the URL displayed in its terminal.

### Subsequent launches
After the initial installation, simply run:

```powershell
.\launch.ps1
```

You do not need to recreate the virtual environment or reinstall dependencies every time.

### Stopping the application

Press `Ctrl+C` in both server terminals, or close the terminal windows.

### PowerShell execution policy

If Windows prevents the scripts from running, you can temporarily allow script execution for the current PowerShell session:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\setup.ps1
```

This setting applies only to the current PowerShell process. Run `launch.ps1` from the same session or repeat the temporary policy change in a new session.

## How to Use

### Upload an audio file

1. Open the VerbatimAI dashboard.
2. Select the audio upload option.
3. Choose an audio file from your computer.
4. Submit the file for transcription.
5. Wait for the generated transcript.
6. Edit, format, or download the transcript.

### Record live audio

1. Open the recording panel.
2. Allow microphone access when prompted by your browser.
3. Start recording.
4. Stop the recording when finished.
5. Submit the recorded audio for transcription.
6. Review and download the generated text.

### Generate a summary

If the AI summarization provider is configured:

1. Generate a transcript.
2. Navigate to the Summarize section.
3. Generate a summary of the transcript.
4. Review the resulting notes.

## Project Structure

```text
VerbatimAI/
│
├── backend/
│   └── app.py
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── venv/                 # Created during setup
├── requirements.txt      # Python dependencies
├── setup.ps1             # Automated installation
├── launch.ps1            # Starts frontend and backend
├── .gitignore
└── README.md
```

## Application Architecture

```text
         User
          |
          v
   React Frontend
          |
          | Audio upload / recording
          v
    Flask Backend
          |
          v
    FFmpeg + Whisper
          |
          | Transcribed text
          v
   Transcript Editor
          |
          +----> Document Export
          |
          +----> AI Summarization
```

The frontend sends audio to the Flask backend. The backend processes the audio using Whisper and returns the generated transcript to the frontend for editing and export.

## Backend API

| Endpoint | Method | Description |
|---|---|---|
| `/api/transcribe` | POST | Accepts an audio file and returns its transcription. |
| `/api/summarize` | POST | Accepts transcript text and generates a summary. |

### Transcription

The transcription endpoint accepts a multipart form-data request containing an `audio` field.

### Summarization

The summarization endpoint accepts a JSON request:

```json
{
    "transcript": "Your transcribed text goes here."
}
```

External AI summarization may require an API key and provider credits. Configure the required credentials locally using environment variables. Never commit API keys to the repository.

## Supported Audio Formats

Common audio formats supported through FFmpeg include:
MP3,WAV,M4A,WebM,FLAC

The configured backend upload limit and available audio codecs determine which files can be processed.

## Whisper Model Configuration

The backend uses the Whisper speech recognition model.

The English-only model can be loaded using:

```python
import whisper

model = whisper.load_model("base.en")
```

For multilingual transcription, use a multilingual model:

```python
model = whisper.load_model("base")
```

Whisper may download model weights on first use, so an internet connection is required for the initial model download. Transcription speed depends on the selected model and available hardware.

## Troubleshooting

### FFmpeg is not recognized
- Install FFmpeg.
- Add its `bin` directory to the system PATH.
- Restart PowerShell.
- Verify the installation using `ffmpeg -version`.

### Microphone recording does not work
- Allow microphone access in your browser.
- Check that your microphone is connected and working.
- Access the application through localhost or HTTPS.

### Frontend cannot connect to the backend
- Ensure the Flask server is running.
- Check that the frontend API URL matches the backend address.
- Check the Flask terminal and browser developer console for errors.

### Python dependency installation fails
- Verify that a compatible Python version is installed.
- Check your internet connection.
- Ensure the virtual environment was created successfully.
- Review the error displayed by pip.

### Transcription is slow
Whisper transcription can be computationally intensive, particularly on systems without a supported GPU. Try a shorter audio recording or a smaller Whisper model.

### Summarization fails
- Verify that the AI provider is configured.
- Check the API key and environment variables.
- Check provider usage limits and available credits.

## Future Improvements
- User authentication and registration.
- Personal note storage with CRUD operations.
- Transcription history.
- Multilingual transcription.
- Speaker identification.
- Improved AI-generated summaries.
- Cloud deployment.