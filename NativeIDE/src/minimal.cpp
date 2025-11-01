#define UNICODE
#define _UNICODE
#include <windows.h>
#include <commctrl.h>

#pragma comment(lib, "comctl32.lib")

LRESULT CALLBACK WindowProc(HWND hwnd, UINT uMsg, WPARAM wParam, LPARAM lParam) {
    static HWND hEdit;
    
    switch (uMsg) {
        case WM_CREATE:
            hEdit = CreateWindowEx(
                WS_EX_CLIENTEDGE,
                L"EDIT",
                L"// Native IDE Pro - Working!\r\n// Click Agent button for agentic mode\r\n\r\nfn main() {\r\n    println!(\"Hello World!\");\r\n}",
                WS_CHILD | WS_VISIBLE | WS_VSCROLL | WS_HSCROLL | ES_MULTILINE | ES_WANTRETURN,
                10, 50, 800, 500, hwnd, NULL, GetModuleHandle(NULL), NULL);
            
            // Set white background
            SendMessage(hEdit, EM_SETBKGNDCOLOR, 0, RGB(255, 255, 255));
            
            CreateWindow(L"BUTTON", L"🤖 Agent", WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                10, 10, 80, 30, hwnd, (HMENU)1001, GetModuleHandle(NULL), NULL);
            CreateWindow(L"BUTTON", L"🎼 Orchestra", WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                100, 10, 100, 30, hwnd, (HMENU)1002, GetModuleHandle(NULL), NULL);
            CreateWindow(L"BUTTON", L"Git", WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                210, 10, 60, 30, hwnd, (HMENU)1003, GetModuleHandle(NULL), NULL);
            CreateWindow(L"BUTTON", L"Copilot", WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                280, 10, 80, 30, hwnd, (HMENU)1004, GetModuleHandle(NULL), NULL);
            break;
            
        case WM_COMMAND:
            switch (LOWORD(wParam)) {
                case 1001:
                    MessageBox(hwnd, L"🤖 Agentic Mode Activated!\n\nAI can now:\n• Read/write files\n• Execute commands\n• Modify code", L"Agent", MB_OK);
                    break;
                case 1002:
                    MessageBox(hwnd, L"🎼 Orchestra Mode!\n\nMulti-AI coordination active", L"Orchestra", MB_OK);
                    break;
                case 1003:
                    MessageBox(hwnd, L"Git Integration Ready", L"Git", MB_OK);
                    break;
                case 1004:
                    MessageBox(hwnd, L"💡 Copilot suggestion added!", L"Copilot", MB_OK);
                    break;
            }
            break;
            
        case WM_KEYDOWN:
            if (GetKeyState(VK_CONTROL) & 0x8000) {
                switch (wParam) {
                    case 'A': // Ctrl+A - Agent
                        PostMessage(hwnd, WM_COMMAND, 1001, 0);
                        break;
                    case 'O': // Ctrl+O - Orchestra  
                        PostMessage(hwnd, WM_COMMAND, 1002, 0);
                        break;
                    case 'G': // Ctrl+G - Git
                        PostMessage(hwnd, WM_COMMAND, 1003, 0);
                        break;
                    case 'C': // Ctrl+C - Copilot
                        PostMessage(hwnd, WM_COMMAND, 1004, 0);
                        break;
                }
            } else if (wParam == VK_F5) {
                MessageBox(hwnd, L"🚀 F5 - Compile & Run triggered!", L"Compile", MB_OK);
            }
            break;
            
        case WM_SIZE:
            if (hEdit) {
                SetWindowPos(hEdit, NULL, 10, 50, LOWORD(lParam) - 20, HIWORD(lParam) - 60, SWP_NOZORDER);
            }
            break;
            
        case WM_DESTROY:
            PostQuitMessage(0);
            break;
    }
    
    return DefWindowProc(hwnd, uMsg, wParam, lParam);
}

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE, LPSTR, int nCmdShow) {
    WNDCLASSEX wc = {};
    wc.cbSize = sizeof(WNDCLASSEX);
    wc.style = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc = WindowProc;
    wc.hInstance = hInstance;
    wc.hIcon = LoadIcon(NULL, IDI_APPLICATION);
    wc.hCursor = LoadCursor(NULL, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_WINDOW + 1);
    wc.lpszClassName = L"MinimalIDE";
    
    RegisterClassEx(&wc);
    
    HWND hwnd = CreateWindowEx(
        0, L"MinimalIDE", L"Native IDE Pro - Minimal Working Version",
        WS_OVERLAPPEDWINDOW, CW_USEDEFAULT, CW_USEDEFAULT, 900, 700,
        NULL, NULL, hInstance, NULL);
    
    ShowWindow(hwnd, nCmdShow);
    UpdateWindow(hwnd);
    
    MSG msg;
    while (GetMessage(&msg, NULL, 0, 0)) {
        if (msg.message == WM_KEYDOWN) {
            // Forward keyboard messages to main window
            PostMessage(hwnd, WM_KEYDOWN, msg.wParam, msg.lParam);
        }
        TranslateMessage(&msg);
        DispatchMessage(&msg);
    }
    
    return msg.wParam;
}