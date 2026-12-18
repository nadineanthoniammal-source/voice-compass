# Offline use

Run these once while you have internet:

    npm i
    ollama pull llama3.2

After that, with the internet off, start Ollama and run `npm run dev`, then open http://localhost:8080 in Chrome.

- Speech you say is understood on this computer (stt-model folder). Keep that folder.
- Spoken answers use the voices installed in Windows.
- Ollama writes the answers on this computer.
