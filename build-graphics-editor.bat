@echo off
echo 🎨 Building Graphics Text Editor...

REM Try Visual Studio first
for /f "tokens=*" %%i in ('"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -property installationPath 2^>nul') do set VS_PATH=%%i
if exist "%VS_PATH%" (
    call "%VS_PATH%\VC\Auxiliary\Build\vcvars64.bat" >nul 2>&1
    cl /O2 /MT graphics-editor.cpp /Fe:graphics-editor.exe d2d1.lib dwrite.lib user32.lib gdi32.lib
    goto :check
)

REM Try MinGW
where g++ >nul 2>&1
if %ERRORLEVEL%==0 (
    g++ -O2 -static graphics-editor.cpp -o graphics-editor.exe -ld2d1 -ldwrite -lgdi32 -luser32
    goto :check
)

echo No compiler found!
pause
exit /b 1

:check
if exist graphics-editor.exe (
    echo ✅ SUCCESS! Ultra-lightweight graphics text editor built!
    echo 📁 Size: 
    for %%A in (graphics-editor.exe) do echo    %%~zA bytes
    echo 🚀 Run: graphics-editor.exe
) else (
    echo ❌ Build failed
)
pause