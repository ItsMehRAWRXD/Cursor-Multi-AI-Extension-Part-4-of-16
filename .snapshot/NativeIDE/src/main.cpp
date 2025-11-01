#define UNICODE
#define _UNICODE
#include <windows.h>
#include <commctrl.h>
#include <commdlg.h>
#include <richedit.h>
#include <string>
#include <vector>

#pragma comment(lib, "comctl32.lib")
#pragma comment(lib, "comdlg32.lib")

class NativeIDE {
private:
    HWND m_hWnd;
    HWND hwndEditor, hwndStatus, hwndToolbar;
    HINSTANCE hInst;
    std::wstring currentFile;
    bool agenticMode = false;
    
public:
    NativeIDE(HINSTANCE hInstance) : hInst(hInstance), m_hWnd(NULL) {}
    
    bool Initialize() {
        WNDCLASSEX wc = {};
        wc.cbSize = sizeof(WNDCLASSEX);
        wc.style = CS_HREDRAW | CS_VREDRAW;
        wc.lpfnWndProc = WindowProc;
        wc.hInstance = hInst;
        wc.hIcon = LoadIcon(NULL, IDI_APPLICATION);
        wc.hCursor = LoadCursor(NULL, IDC_ARROW);
        wc.hbrBackground = (HBRUSH)(COLOR_WINDOW + 1);
        wc.lpszClassName = L"NativeIDE";
        wc.cbWndExtra = sizeof(NativeIDE*);
        
        if (!RegisterClassEx(&wc)) return false;
        
        m_hWnd = CreateWindowEx(
            WS_EX_ACCEPTFILES,
            L"NativeIDE",
            L"Native IDE Pro - Agentic & Orchestra",
            WS_OVERLAPPEDWINDOW,
            CW_USEDEFAULT, CW_USEDEFAULT, 1400, 900,
            NULL, NULL, hInst, this
        );
        
        return m_hWnd != NULL;
    }
    
    void CreateControls() {
        hwndToolbar = CreateWindowEx(0, TOOLBARCLASSNAME, NULL,
            WS_CHILD | WS_VISIBLE | TBSTYLE_FLAT,
            0, 0, 0, 0, m_hWnd, NULL, hInst, NULL);
        
        TBBUTTON buttons[] = {
            {0, 1001, TBSTATE_ENABLED, TBSTYLE_BUTTON, {0}, 0, (INT_PTR)L"New"},
            {1, 1002, TBSTATE_ENABLED, TBSTYLE_BUTTON, {0}, 0, (INT_PTR)L"Open"},
            {2, 1003, TBSTATE_ENABLED, TBSTYLE_BUTTON, {0}, 0, (INT_PTR)L"Save"},
            {0, 0, 0, TBSTYLE_SEP, {0}, 0, 0},
            {3, 1004, TBSTATE_ENABLED, TBSTYLE_BUTTON, {0}, 0, (INT_PTR)L"Agent"},
            {4, 1005, TBSTATE_ENABLED, TBSTYLE_BUTTON, {0}, 0, (INT_PTR)L"Orchestra"},
        };
        
        SendMessage(hwndToolbar, TB_BUTTONSTRUCTSIZE, sizeof(TBBUTTON), 0);
        SendMessage(hwndToolbar, TB_ADDBUTTONS, 6, (LPARAM)buttons);
        
        LoadLibrary(L"riched20.dll");
        hwndEditor = CreateWindowEx(
            WS_EX_CLIENTEDGE, RICHEDIT_CLASS,
            L"// Native IDE Pro - Agentic Coding System\n"
            L"// Press Ctrl+A for Agent mode, Ctrl+O for Orchestra\n\n"
            L"#include <iostream>\n\n"
            L"int main() {\n"
            L"    std::cout << \"Hello from Native IDE Pro!\" << std::endl;\n"
            L"    return 0;\n"
            L"}",
            WS_CHILD | WS_VISIBLE | WS_VSCROLL | ES_MULTILINE | ES_WANTRETURN,
            0, 30, 0, 0, m_hWnd, NULL, hInst, NULL);
        
        hwndStatus = CreateWindowEx(0, STATUSCLASSNAME, NULL,
            WS_CHILD | WS_VISIBLE | SBARS_SIZEGRIP,
            0, 0, 0, 0, m_hWnd, NULL, hInst, NULL);
        
        SendMessage(hwndStatus, SB_SETTEXT, 0, (LPARAM)L"Ready - Agent: OFF | Orchestra: OFF");
        SendMessage(hwndEditor, EM_SETBKGNDCOLOR, 0, RGB(30, 30, 30));
    }
    
    void OnCommand(WPARAM wParam) {
        switch (LOWORD(wParam)) {
            case 1001: NewFile(); break;
            case 1002: OpenFile(); break;
            case 1003: SaveFile(); break;
            case 1004: ToggleAgent(); break;
            case 1005: StartOrchestra(); break;
        }
    }
    
    void NewFile() {
        SetWindowText(hwndEditor, L"");
        currentFile.clear();
        SetWindowText(m_hWnd, L"Native IDE Pro - New File");
    }
    
    void OpenFile() {
        OPENFILENAME ofn = {};
        wchar_t szFile[260] = {};
        
        ofn.lStructSize = sizeof(ofn);
        ofn.hwndOwner = m_hWnd;
        ofn.lpstrFile = szFile;
        ofn.nMaxFile = sizeof(szFile);
        ofn.lpstrFilter = L"C++ Files\0*.cpp\0C Files\0*.c\0All Files\0*.*\0";
        ofn.Flags = OFN_PATHMUSTEXIST | OFN_FILEMUSTEXIST;
        
        if (GetOpenFileName(&ofn)) {
            HANDLE hFile = CreateFile(szFile, GENERIC_READ, 0, NULL, OPEN_EXISTING, 0, NULL);
            if (hFile != INVALID_HANDLE_VALUE) {
                DWORD fileSize = GetFileSize(hFile, NULL);
                if (fileSize > 0 && fileSize < 1000000) {
                    std::vector<char> buffer(fileSize + 1);
                    DWORD bytesRead;
                    ReadFile(hFile, buffer.data(), fileSize, &bytesRead, NULL);
                    buffer[bytesRead] = 0;
                    
                    int wideSize = MultiByteToWideChar(CP_UTF8, 0, buffer.data(), bytesRead, NULL, 0);
                    std::vector<wchar_t> wideBuffer(wideSize + 1);
                    MultiByteToWideChar(CP_UTF8, 0, buffer.data(), bytesRead, wideBuffer.data(), wideSize);
                    wideBuffer[wideSize] = 0;
                    
                    SetWindowText(hwndEditor, wideBuffer.data());
                    currentFile = szFile;
                }
                CloseHandle(hFile);
            }
        }
    }
    
    void SaveFile() {
        if (currentFile.empty()) {
            OPENFILENAME ofn = {};
            wchar_t szFile[260] = {};
            
            ofn.lStructSize = sizeof(ofn);
            ofn.hwndOwner = m_hWnd;
            ofn.lpstrFile = szFile;
            ofn.nMaxFile = sizeof(szFile);
            ofn.lpstrFilter = L"C++ Files\0*.cpp\0C Files\0*.c\0All Files\0*.*\0";
            ofn.Flags = OFN_PATHMUSTEXIST | OFN_OVERWRITEPROMPT;
            
            if (GetSaveFileName(&ofn)) {
                currentFile = szFile;
            } else return;
        }
        
        int textLength = GetWindowTextLength(hwndEditor);
        if (textLength > 0) {
            std::vector<wchar_t> buffer(textLength + 1);
            GetWindowText(hwndEditor, buffer.data(), textLength + 1);
            
            int utf8Size = WideCharToMultiByte(CP_UTF8, 0, buffer.data(), -1, NULL, 0, NULL, NULL);
            std::vector<char> utf8Buffer(utf8Size);
            WideCharToMultiByte(CP_UTF8, 0, buffer.data(), -1, utf8Buffer.data(), utf8Size, NULL, NULL);
            
            HANDLE hFile = CreateFile(currentFile.c_str(), GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, 0, NULL);
            if (hFile != INVALID_HANDLE_VALUE) {
                DWORD bytesWritten;
                WriteFile(hFile, utf8Buffer.data(), utf8Size - 1, &bytesWritten, NULL);
                CloseHandle(hFile);
                MessageBox(m_hWnd, L"File saved successfully!", L"Save", MB_OK);
            }
        }
    }
    
    void ToggleAgent() {
        agenticMode = !agenticMode;
        wchar_t status[256];
        swprintf_s(status, L"Ready - Agent: %s | Orchestra: OFF", agenticMode ? L"ON" : L"OFF");
        SendMessage(hwndStatus, SB_SETTEXT, 0, (LPARAM)status);
        
        MessageBox(m_hWnd,
            agenticMode ? 
                L"🤖 Agentic Mode ACTIVATED\n\nAI can now:\n• Read/write files\n• Execute commands\n• Modify code autonomously" :
                L"🤖 Agentic Mode DEACTIVATED",
            L"Agent Mode", MB_OK | MB_ICONINFORMATION);
    }
    
    void StartOrchestra() {
        MessageBox(m_hWnd,
            L"🎼 AI Orchestra Initializing...\n\n"
            L"Master Agent coordinating:\n"
            L"• 🏗️ System Architect\n"
            L"• 💻 Code Generator\n"
            L"• 🧪 Test Engineer\n"
            L"• ⚡ Performance Optimizer\n"
            L"• 📚 Documentation Writer\n\n"
            L"Ready for complex project tasks!",
            L"Orchestra Mode", MB_OK | MB_ICONINFORMATION);
        
        SendMessage(hwndStatus, SB_SETTEXT, 0, (LPARAM)L"Ready - Agent: ON | Orchestra: ACTIVE");
    }
    
    void OnSize(LPARAM lParam) {
        int width = LOWORD(lParam);
        int height = HIWORD(lParam);
        
        SendMessage(hwndToolbar, TB_AUTOSIZE, 0, 0);
        
        RECT toolbarRect;
        GetWindowRect(hwndToolbar, &toolbarRect);
        int toolbarHeight = toolbarRect.bottom - toolbarRect.top;
        
        SetWindowPos(hwndEditor, NULL, 0, toolbarHeight, width, height - toolbarHeight - 25, SWP_NOZORDER);
        SendMessage(hwndStatus, WM_SIZE, 0, 0);
    }
    
    static LRESULT CALLBACK WindowProc(HWND hwnd, UINT uMsg, WPARAM wParam, LPARAM lParam) {
        NativeIDE* ide = nullptr;
        
        if (uMsg == WM_NCCREATE) {
            CREATESTRUCT* cs = (CREATESTRUCT*)lParam;
            ide = (NativeIDE*)cs->lpCreateParams;
            SetWindowLongPtr(hwnd, 0, (LONG_PTR)ide);
        } else {
            ide = (NativeIDE*)GetWindowLongPtr(hwnd, 0);
        }
        
        if (ide) {
            switch (uMsg) {
                case WM_CREATE:
                    ide->CreateControls();
                    return 0;
                case WM_COMMAND:
                    ide->OnCommand(wParam);
                    return 0;
                case WM_KEYDOWN:
                    if (GetKeyState(VK_CONTROL) & 0x8000) {
                        switch (wParam) {
                            case 'A': ide->ToggleAgent(); break;
                            case 'O': ide->StartOrchestra(); break;
                        }
                    }
                    return 0;
                case WM_SIZE:
                    ide->OnSize(lParam);
                    return 0;
                case WM_DESTROY:
                    PostQuitMessage(0);
                    return 0;
            }
        }
        
        return DefWindowProc(hwnd, uMsg, wParam, lParam);
    }
    
    int Run() {
        ShowWindow(m_hWnd, SW_SHOW);
        UpdateWindow(m_hWnd);
        
        MSG msg;
        while (GetMessage(&msg, NULL, 0, 0)) {
            TranslateMessage(&msg);
            DispatchMessage(&msg);
        }
        
        return (int)msg.wParam;
    }
};

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE, LPSTR, int) {
    INITCOMMONCONTROLSEX icex = {};
    icex.dwSize = sizeof(icex);
    icex.dwICC = ICC_WIN95_CLASSES;
    InitCommonControlsEx(&icex);
    
    NativeIDE ide(hInstance);
    if (!ide.Initialize()) {
        MessageBox(NULL, L"Failed to initialize Native IDE!", L"Error", MB_OK | MB_ICONERROR);
        return 1;
    }
    
    return ide.Run();
}