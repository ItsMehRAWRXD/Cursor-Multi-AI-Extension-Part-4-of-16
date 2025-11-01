@echo off
echo Installing Cursor AI Copilot Extension...

echo Building the extension...
call build.bat

echo.
echo Installation Instructions:
echo 1. Open Cursor IDE
echo 2. Press Ctrl+Shift+X to open Extensions
echo 3. Click the "..." menu and select "Install from VSIX..."
echo 4. Navigate to this folder and select the .vsix file
echo 5. Restart Cursor if prompted
echo.
echo After installation:
echo - Press Ctrl+Shift+P and run "Activate AI Copilot"
echo - Run "Authenticate with ChatGPT" to login
echo - Press Ctrl+Shift+A to open AI chat
echo.
pause
