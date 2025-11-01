@echo off 
REM Portable C/C++ compiler using system tools 
if "%~x1"==".c" cl /nologo /O2 /MT /Fe:%~n1.exe %1 
if "%~x1"==".cpp" cl /nologo /O2 /MT /std:c++17 /Fe:%~n1.exe %1 
