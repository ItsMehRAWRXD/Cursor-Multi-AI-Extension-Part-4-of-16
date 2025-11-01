@echo off
cl /nologo src\simple.cpp /Fe:SimpleIDE.exe kernel32.lib user32.lib
if exist SimpleIDE.exe (
    echo ✅ Built! Press F5 in the IDE
    start SimpleIDE.exe
) else (
    echo ❌ Failed
)
pause