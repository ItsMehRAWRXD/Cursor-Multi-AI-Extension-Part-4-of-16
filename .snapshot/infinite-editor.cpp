#include <windows.h>
#include <gl/gl.h>
#include <sapi.h>
#include <string>
#include <vector>
#include <map>
#include <cmath>

#pragma comment(lib, "opengl32.lib")
#pragma comment(lib, "sapi.lib")

class InfiniteEditor {
private:
    HWND hwnd;
    HDC hdc;
    HGLRC hrc;
    std::vector<std::wstring> buffer;
    std::map<wchar_t, int> themes;
    int cx = 0, cy = 0;
    float time = 0;
    ISpVoice* voice;
    
    // Infinite customization variables
    float bgHue = 0.5f;
    float textScale = 1.0f;
    float cursorPulse = 1.0f;
    int renderMode = 0; // 0=normal, 1=neon, 2=matrix, 3=fire
    bool particleMode = false;
    float zoom = 1.0f;
    
public:
    void Init(HWND window) {
        hwnd = window;
        hdc = GetDC(hwnd);
        
        PIXELFORMATDESCRIPTOR pfd = {sizeof(PIXELFORMATDESCRIPTOR), 1, PFD_DRAW_TO_WINDOW | PFD_SUPPORT_OPENGL | PFD_DOUBLEBUFFER, PFD_TYPE_RGBA, 32};
        SetPixelFormat(hdc, ChoosePixelFormat(hdc, &pfd), &pfd);
        hrc = wglCreateContext(hdc);
        wglMakeCurrent(hdc, hrc);
        
        glEnable(GL_BLEND);
        glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
        
        CoInitialize(NULL);
        CoCreateInstance(CLSID_SpVoice, NULL, CLSCTX_ALL, IID_ISpVoice, (void**)&voice);
        RegisterTouchWindow(hwnd, 0);
        
        buffer.push_back(L"// Infinite Graphics Editor");
        buffer.push_back(L"// F2-F5: Change themes");
        buffer.push_back(L"// Mouse wheel: Zoom");
        buffer.push_back(L"// Ctrl+P: Particles");
        buffer.push_back(L"");
    }
    
    void Render() {
        time += 0.016f;
        
        // Dynamic background based on mode
        switch(renderMode) {
            case 0: RenderNormalBg(); break;
            case 1: RenderNeonBg(); break;
            case 2: RenderMatrixBg(); break;
            case 3: RenderFireBg(); break;
        }
        
        // Zoom transform
        glPushMatrix();
        glScalef(zoom, zoom, 1.0f);
        
        // Render text with current theme
        for (int y = 0; y < buffer.size(); y++) {
            for (int x = 0; x < buffer[y].length(); x++) {
                wchar_t c = buffer[y][x];
                float posX = x * 0.025f * textScale - 0.95f;
                float posY = 0.9f - y * 0.06f * textScale;
                
                RenderCharWithTheme(c, posX, posY, renderMode);
            }
        }
        
        // Animated cursor
        RenderCursor();
        
        // Particle effects
        if (particleMode) RenderParticles();
        
        glPopMatrix();
        SwapBuffers(hdc);
    }
    
    void RenderNormalBg() {
        glClear(GL_COLOR_BUFFER_BIT);
        float r = sin(bgHue) * 0.1f + 0.1f;
        float g = sin(bgHue + 2) * 0.1f + 0.1f;
        float b = sin(bgHue + 4) * 0.1f + 0.1f;
        glClearColor(r, g, b, 1.0f);
    }
    
    void RenderNeonBg() {
        glClear(GL_COLOR_BUFFER_BIT);
        glClearColor(0.0f, 0.0f, 0.1f, 1.0f);
        
        // Neon grid
        glColor4f(0.0f, 1.0f, 1.0f, 0.3f);
        glBegin(GL_LINES);
        for (float i = -1; i <= 1; i += 0.1f) {
            glVertex2f(i, -1); glVertex2f(i, 1);
            glVertex2f(-1, i); glVertex2f(1, i);
        }
        glEnd();
    }
    
    void RenderMatrixBg() {
        glClear(GL_COLOR_BUFFER_BIT);
        glClearColor(0.0f, 0.0f, 0.0f, 1.0f);
        
        // Matrix rain effect
        glColor4f(0.0f, 1.0f, 0.0f, 0.5f);
        for (int i = 0; i < 20; i++) {
            float x = (i * 0.1f) - 1.0f;
            float y = fmod(time * 2 + i, 2.0f) - 1.0f;
            glBegin(GL_POINTS);
            glVertex2f(x, y);
            glEnd();
        }
    }
    
    void RenderFireBg() {
        glClear(GL_COLOR_BUFFER_BIT);
        glClearColor(0.1f, 0.0f, 0.0f, 1.0f);
        
        // Fire effect
        for (int i = 0; i < 50; i++) {
            float x = sin(time + i) * 0.5f;
            float y = cos(time * 0.5f + i) * 0.3f - 0.5f;
            float intensity = (sin(time * 3 + i) + 1) * 0.5f;
            
            glColor4f(1.0f, intensity * 0.5f, 0.0f, intensity * 0.3f);
            glBegin(GL_TRIANGLES);
            glVertex2f(x, y);
            glVertex2f(x - 0.01f, y - 0.05f);
            glVertex2f(x + 0.01f, y - 0.05f);
            glEnd();
        }
    }
    
    void RenderCharWithTheme(wchar_t c, float x, float y, int theme) {
        switch(theme) {
            case 0: // Normal
                glColor3f(0.8f, 0.8f, 0.9f);
                break;
            case 1: // Neon
                glColor3f(0.0f, 1.0f, 1.0f);
                break;
            case 2: // Matrix
                glColor3f(0.0f, 1.0f, 0.0f);
                break;
            case 3: // Fire
                glColor3f(1.0f, 0.5f + sin(time * 5) * 0.3f, 0.0f);
                break;
        }
        
        // Enhanced character rendering
        glPointSize(3 * textScale);
        glBegin(GL_POINTS);
        
        if (c >= L'A' && c <= L'Z') {
            // Render capital letters with style
            for (int i = 0; i < 5; i++) {
                for (int j = 0; j < 3; j++) {
                    if (theme == 1) {
                        // Neon glow effect
                        glColor4f(0.0f, 1.0f, 1.0f, 0.8f - (i + j) * 0.1f);
                    }
                    glVertex2f(x + j * 0.003f * textScale, y - i * 0.008f * textScale);
                }
            }
        } else {
            // Default rendering
            glVertex2f(x, y);
            glVertex2f(x + 0.008f * textScale, y);
            glVertex2f(x, y - 0.02f * textScale);
            glVertex2f(x + 0.008f * textScale, y - 0.02f * textScale);
        }
        glEnd();
    }
    
    void RenderCursor() {
        float pulse = (sin(time * cursorPulse * 6) + 1) * 0.4f + 0.2f;
        
        switch(renderMode) {
            case 0: glColor4f(0.9f, 0.9f, 1.0f, pulse); break;
            case 1: glColor4f(0.0f, 1.0f, 1.0f, pulse); break;
            case 2: glColor4f(0.0f, 1.0f, 0.0f, pulse); break;
            case 3: glColor4f(1.0f, 0.5f, 0.0f, pulse); break;
        }
        
        glLineWidth(3);
        glBegin(GL_LINES);
        float cursorX = cx * 0.025f * textScale - 0.95f;
        float cursorY = 0.9f - cy * 0.06f * textScale;
        glVertex2f(cursorX, cursorY);
        glVertex2f(cursorX, cursorY - 0.05f * textScale);
        glEnd();
    }
    
    void RenderParticles() {
        glColor4f(1.0f, 1.0f, 1.0f, 0.5f);
        glPointSize(2);
        glBegin(GL_POINTS);
        for (int i = 0; i < 100; i++) {
            float x = sin(time * 0.1f + i) * 0.8f;
            float y = cos(time * 0.15f + i) * 0.6f;
            glVertex2f(x, y);
        }
        glEnd();
    }
    
    void OnChar(wchar_t c) {
        if (c == L'\r') {
            buffer.insert(buffer.begin() + cy + 1, L"");
            cy++; cx = 0;
        } else if (c == L'\b') {
            if (cx > 0) {
                buffer[cy].erase(cx - 1, 1);
                cx--;
            }
        } else if (c >= 32) {
            buffer[cy].insert(cx, 1, c);
            cx++;
            
            if (voice) {
                std::wstring speak = L"";
                speak += c;
                voice->Speak(speak.c_str(), SPF_ASYNC, NULL);
            }
        }
    }
    
    void OnKey(int key) {
        bool ctrl = GetKeyState(VK_CONTROL) & 0x8000;
        
        switch(key) {
            case VK_LEFT: if (cx > 0) cx--; break;
            case VK_RIGHT: if (cx < buffer[cy].length()) cx++; break;
            case VK_UP: if (cy > 0) { cy--; cx = min(cx, (int)buffer[cy].length()); } break;
            case VK_DOWN: if (cy < buffer.size() - 1) { cy++; cx = min(cx, (int)buffer[cy].length()); } break;
            
            case VK_F2: renderMode = 0; break; // Normal
            case VK_F3: renderMode = 1; break; // Neon
            case VK_F4: renderMode = 2; break; // Matrix
            case VK_F5: renderMode = 3; break; // Fire
            
            case 'P': if (ctrl) particleMode = !particleMode; break;
            case VK_ADD: textScale += 0.1f; break;
            case VK_SUBTRACT: textScale = max(0.5f, textScale - 0.1f); break;
        }
    }
    
    void OnScroll(int delta) {
        zoom += delta > 0 ? 0.1f : -0.1f;
        zoom = max(0.5f, min(3.0f, zoom));
    }
};

InfiniteEditor editor;

LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch(msg) {
        case WM_CREATE: editor.Init(hwnd); SetTimer(hwnd, 1, 16, NULL); return 0;
        case WM_TIMER: editor.Render(); return 0;
        case WM_CHAR: editor.OnChar((wchar_t)wParam); return 0;
        case WM_KEYDOWN: editor.OnKey(wParam); return 0;
        case WM_MOUSEWHEEL: editor.OnScroll(GET_WHEEL_DELTA_WPARAM(wParam)); return 0;
        case WM_SIZE: glViewport(0, 0, LOWORD(lParam), HIWORD(lParam)); return 0;
        case WM_DESTROY: PostQuitMessage(0); return 0;
    }
    return DefWindowProc(hwnd, msg, wParam, lParam);
}

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE, LPSTR, int nCmdShow) {
    WNDCLASS wc = {0, WndProc, 0, 0, hInstance, 0, LoadCursor(0, IDC_IBEAM), 0, 0, L"InfiniteEditor"};
    RegisterClass(&wc);
    
    HWND hwnd = CreateWindow(L"InfiniteEditor", L"∞ Infinite Graphics Text Editor", 
                            WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_THICKFRAME | WS_MINIMIZEBOX | WS_MAXIMIZEBOX,
                            100, 100, 1000, 800, 0, 0, hInstance, 0);
    ShowWindow(hwnd, nCmdShow);
    
    MSG msg;
    while(GetMessage(&msg, 0, 0, 0)) {
        TranslateMessage(&msg);
        DispatchMessage(&msg);
    }
    return 0;
}