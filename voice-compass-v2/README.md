# Voice Compass (EduVoice)

An **offline, voice-first AI tutor for visually impaired learners in India.**
Speak a question, hear the answer. It runs on your own computer with no internet and no API fees.

## Features
- **Voice-first learning:** lessons on any subject, spoken and shown on screen.
- **Exam preparation, government schemes and job guidance** for disabled learners.
- **Check My Level:** a 5-question voice quiz that finds your level.
- **Learner profile:** remembers what you study and adapts every answer to your level.
- **Snap and Listen:** photograph a page or letter and hear it explained.
- **Voice controls:** say "slower", "simpler", "give an example" or "repeat".
- **Offline by design:** speech recognition, the AI (Ollama) and spoken answers all run locally.
- **Accessible:** keyboard friendly, screen reader labels and a high-contrast mode.

## Built with
React, TypeScript, Vite, Tailwind CSS, [Ollama](https://ollama.com) (local AI), Sherpa-ONNX (offline speech recognition), Web Speech API (spoken answers).

## Run it locally
Needs [Node.js](https://nodejs.org), [Ollama](https://ollama.com/download) and Chrome.

```bash
git clone https://github.com/YOUR-USERNAME/voice-compass.git
cd voice-compass
npm i
ollama pull llama3.2
```

Download the offline speech model (once) into the project folder:

```bash
curl -L -o model.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-streaming-zipformer-en-kroko-2025-08-06.tar.bz2
mkdir stt-model
tar -xjf model.tar.bz2 -C stt-model
```

Start it and open http://localhost:8080 :

```bash
npm run dev
```

For photo reading, also run `ollama pull gemma3:4b`.

## Deploy it online (Vercel)
The website can run online too. It uses the cloud AI there and Ollama when run locally.
1. Push the project to GitHub, then import the repo on vercel.com.
2. Create a free key at console.groq.com and add it in Vercel under Settings, Environment Variables, as `GROQ_API_KEY`.
3. Click Deploy. The offline speech model only runs on a local computer, so the deployed site uses Chrome's online voice recognition.

## Use it on a phone
With the phone on the same Wi-Fi as the computer, run `npm run dev -- --mode phone` and open `https://YOUR-COMPUTER-IP:8080` on the phone.

## Limits
- Offline speech recognition is English only.
- Quiz questions are written by the AI, so check important facts.
- The AI and speech model run on the computer, so a deployed web page cannot answer questions by itself.

## Author
Nadine, B.Tech Information Technology, SMVEC, Puducherry.
