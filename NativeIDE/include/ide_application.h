#pragma once

#include "native_ide.h"
#include "main_window.h"

class IDEApplication {
private:
    HINSTANCE m_hInstance;
    std::unique_ptr<MainWindow> m_mainWindow;
    std::unique_ptr<EditorCore> m_editor;
    std::unique_ptr<CompilerIntegration> m_compiler;
    std::unique_ptr<PluginManager> m_plugins;
    std::unique_ptr<ProjectManager> m_projectManager;
    std::unique_ptr<FileManager> m_fileManager;
    std::unique_ptr<GitIntegration> m_gitIntegration;
    
    // Application state
    bool m_initialized = false;
    std::wstring m_appDirectory;
    std::wstring m_configPath;
    
public:
    explicit IDEApplication(HINSTANCE hInstance);
    ~IDEApplication();
    
    bool Initialize();
    int Run(int nCmdShow);
    void Shutdown();
    
    // Accessors
    HINSTANCE GetInstance() const { return m_hInstance; }
    MainWindow* GetMainWindow() const { return m_mainWindow.get(); }
    EditorCore* GetEditor() const { return m_editor.get(); }
    CompilerIntegration* GetCompiler() const { return m_compiler.get(); }
    PluginManager* GetPluginManager() const { return m_plugins.get(); }
    ProjectManager* GetProjectManager() const { return m_projectManager.get(); }
    FileManager* GetFileManager() const { return m_fileManager.get(); }
    GitIntegration* GetGitIntegration() const { return m_gitIntegration.get(); }
    
    const std::wstring& GetAppDirectory() const { return m_appDirectory; }
    const std::wstring& GetConfigPath() const { return m_configPath; }
    
    // Application actions
    bool OpenProject(const std::wstring& projectPath);
    bool OpenFolder(const std::wstring& folderPath);
    bool CreateNewProject(const std::wstring& name, const std::wstring& path, const std::string& templateName);
    bool CloneRepository(const std::string& url, const std::wstring& localPath);
    
    // File operations
    bool OpenFile(const std::wstring& filePath);
    bool SaveFile(const std::wstring& filePath = L"");
    bool SaveFileAs(const std::wstring& filePath);
    
    // Build operations
    CompileResult CompileCurrentFile();
    CompileResult BuildProject();
    bool RunExecutable(const std::wstring& exePath);
    bool StartDebugging();
    
private:
    bool InitializeDirectories();
    bool InitializeComponents();
    bool LoadConfiguration();
    bool SaveConfiguration();
    void SetupDefaultConfiguration();
};