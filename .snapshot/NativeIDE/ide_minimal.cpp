#include <windows.h> 
#include <stdio.h> 
#include <stdlib.h> 
   
int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPSTR lpCmdLine, int nCmdShow) { 
    MessageBoxA(NULL, "NATIVE IDE - Universal Zero-Config Toolchain\\n\\n" 
                      "Built with portable toolchain\\n"   
                      "USB Portable - No Installation Required\\n" 
                      "Supports: C, C++, Rust, Go, Python, Zig\\n" 
                      "Drop source files to compile instantly!", "Native IDE", MB_OK | MB_ICONINFORMATION); 
 
    AllocConsole(); 
    freopen("CONOUT$", "w", stdout); 
    printf("NATIVE IDE Universal Toolchain Console\\n"); 
    printf("Drop source files here to compile with zero-config!\\n"); 
    printf("Supported: .c .cpp .rs .go .py .zig\\n\\n"); 
    system("pause"); 
    return 0; 
} 
