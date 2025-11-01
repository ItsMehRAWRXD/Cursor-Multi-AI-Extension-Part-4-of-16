@echo off
echo Testing Ollama connection...

curl -X POST http://localhost:11434/api/generate -H "Content-Type: application/json" -d "{\"model\":\"codellama:7b\",\"prompt\":\"Write hello world in C++\",\"stream\":false}"

pause