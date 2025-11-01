#include "plugin_manager.h"
#include "ide_application.h"

PluginManager::PluginManager(IDEApplication* app) : m_app(app) {}

PluginManager::~PluginManager() {
    UnloadAllPlugins();
}

bool PluginManager::LoadAllPlugins(const std::wstring& pluginDirectory) {
    m_pluginDirectory = pluginDirectory;
    
    if (!IDEUtils::PathExists(pluginDirectory)) {
        // Create plugin directory if it doesn't exist
        CreateDirectoryW(pluginDirectory.c_str(), nullptr);
        return true;  // Not an error if directory didn't exist
    }
    
    ScanForPlugins(pluginDirectory);
    return true;
}

bool PluginManager::LoadPlugin(const std::wstring& pluginPath) {
    if (!IDEUtils::PathExists(pluginPath)) {
        return false;
    }
    
    std::unique_ptr<PluginInfo> pluginInfo;
    if (!LoadPluginFromFile(pluginPath, pluginInfo)) {
        return false;
    }
    
    // Check if plugin with same name is already loaded
    for (const auto& existing : m_plugins) {
        if (existing->name == pluginInfo->name) {
            // Plugin already loaded
            return false;
        }
    }
    
    m_plugins.push_back(std::move(pluginInfo));
    return true;
}

bool PluginManager::UnloadPlugin(const std::wstring& pluginName) {
    for (auto it = m_plugins.begin(); it != m_plugins.end(); ++it) {
        if ((*it)->name == pluginName) {
            PluginInfo* plugin = it->get();
            
            // Shutdown the plugin
            if (plugin->instance && plugin->isLoaded) {
                plugin->instance->Shutdown();
            }
            
            // Unload the DLL
            if (plugin->moduleHandle) {
                FreeLibrary(plugin->moduleHandle);
            }
            
            // Remove from list
            m_plugins.erase(it);
            return true;
        }
    }
    
    return false;
}

void PluginManager::UnloadAllPlugins() {
    for (auto& plugin : m_plugins) {
        if (plugin->instance && plugin->isLoaded) {
            plugin->instance->Shutdown();
        }
        
        if (plugin->moduleHandle) {
            FreeLibrary(plugin->moduleHandle);
        }
    }
    
    m_plugins.clear();
}

std::vector<PluginInfo*> PluginManager::GetLoadedPlugins() const {
    std::vector<PluginInfo*> plugins;
    
    for (const auto& plugin : m_plugins) {
        if (plugin->isLoaded) {
            plugins.push_back(plugin.get());
        }
    }
    
    return plugins;
}

PluginInfo* PluginManager::GetPlugin(const std::wstring& name) const {
    for (const auto& plugin : m_plugins) {
        if (plugin->name == name) {
            return plugin.get();
        }
    }
    
    return nullptr;
}

bool PluginManager::IsPluginLoaded(const std::wstring& name) const {
    PluginInfo* plugin = GetPlugin(name);
    return plugin && plugin->isLoaded;
}

bool PluginManager::EnablePlugin(const std::wstring& name, bool enabled) {
    PluginInfo* plugin = GetPlugin(name);
    if (plugin) {
        plugin->isEnabled = enabled;
        return true;
    }
    
    return false;
}

void PluginManager::NotifyFileOpened(const std::wstring& filename) {
    for (const auto& plugin : m_plugins) {
        if (plugin->isLoaded && plugin->isEnabled && plugin->instance) {
            try {
                plugin->instance->OnFileOpened(filename);
            } catch (...) {
                // Plugin threw exception, continue with other plugins
            }
        }
    }
}

void PluginManager::NotifyFileSaved(const std::wstring& filename) {
    for (const auto& plugin : m_plugins) {
        if (plugin->isLoaded && plugin->isEnabled && plugin->instance) {
            try {
                plugin->instance->OnFileSaved(filename);
            } catch (...) {
                // Plugin threw exception, continue with other plugins
            }
        }
    }
}

void PluginManager::NotifyMenuCommand(int command_id) {
    for (const auto& plugin : m_plugins) {
        if (plugin->isLoaded && plugin->isEnabled && plugin->instance) {
            try {
                plugin->instance->OnMenuCommand(command_id);
            } catch (...) {
                // Plugin threw exception, continue with other plugins
            }
        }
    }
}

void PluginManager::NotifyKeyPressed(int key_code, int modifiers) {
    for (const auto& plugin : m_plugins) {
        if (plugin->isLoaded && plugin->isEnabled && plugin->instance) {
            try {
                plugin->instance->OnKeyPressed(key_code, modifiers);
            } catch (...) {
                // Plugin threw exception, continue with other plugins
            }
        }
    }
}

void PluginManager::NotifyRender(ID2D1RenderTarget* target, const RECT& rect) {
    for (const auto& plugin : m_plugins) {
        if (plugin->isLoaded && plugin->isEnabled && plugin->instance) {
            try {
                plugin->instance->OnRender(target, rect);
            } catch (...) {
                // Plugin threw exception, continue with other plugins
            }
        }
    }
}

void PluginManager::NotifyProjectOpened(const std::wstring& project_path) {
    for (const auto& plugin : m_plugins) {
        if (plugin->isLoaded && plugin->isEnabled && plugin->instance) {
            try {
                plugin->instance->OnProjectOpened(project_path);
            } catch (...) {
                // Plugin threw exception, continue with other plugins
            }
        }
    }
}

std::vector<std::wstring> PluginManager::DiscoverPlugins(const std::wstring& directory) const {
    std::vector<std::wstring> pluginFiles;
    
    std::wstring searchPattern = directory + L"\\*.dll";
    
    WIN32_FIND_DATAW findData;
    HANDLE hFind = FindFirstFileW(searchPattern.c_str(), &findData);
    
    if (hFind != INVALID_HANDLE_VALUE) {
        do {
            if (!(findData.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY)) {
                std::wstring pluginPath = directory + L"\\" + findData.cFileName;
                pluginFiles.push_back(pluginPath);
            }
        } while (FindNextFileW(hFind, &findData));
        
        FindClose(hFind);
    }
    
    return pluginFiles;
}

bool PluginManager::LoadPluginFromFile(const std::wstring& pluginPath, std::unique_ptr<PluginInfo>& pluginInfo) {
    // Load the DLL
    HMODULE hModule = LoadLibraryW(pluginPath.c_str());
    if (!hModule) {
        return false;
    }
    
    // Get the plugin creation function
    CreatePluginFunc createFunc = reinterpret_cast<CreatePluginFunc>(
        GetProcAddress(hModule, "CreatePlugin"));
    
    if (!createFunc) {
        FreeLibrary(hModule);
        return false;
    }
    
    // Create plugin instance
    IPlugin* pluginInstance = createFunc();
    if (!pluginInstance) {
        FreeLibrary(hModule);
        return false;
    }
    
    // Initialize the plugin
    if (!pluginInstance->Initialize(m_app)) {
        delete pluginInstance;
        FreeLibrary(hModule);
        return false;
    }
    
    // Create plugin info
    pluginInfo = std::make_unique<PluginInfo>();
    pluginInfo->name = IDEUtils::StringToWString(pluginInstance->GetName());
    pluginInfo->version = IDEUtils::StringToWString(pluginInstance->GetVersion());
    pluginInfo->fileName = IDEUtils::GetFileName(pluginPath);
    pluginInfo->description = L"";  // TODO: Add description support to plugin interface
    pluginInfo->moduleHandle = hModule;
    pluginInfo->instance.reset(pluginInstance);
    pluginInfo->isLoaded = true;
    pluginInfo->isEnabled = true;
    
    return true;
}

void PluginManager::ScanForPlugins(const std::wstring& directory) {
    auto pluginFiles = DiscoverPlugins(directory);
    
    for (const auto& pluginFile : pluginFiles) {
        std::unique_ptr<PluginInfo> pluginInfo;
        if (LoadPluginFromFile(pluginFile, pluginInfo)) {
            // Check for duplicates
            bool isDuplicate = false;
            for (const auto& existing : m_plugins) {
                if (existing->name == pluginInfo->name) {
                    isDuplicate = true;
                    break;
                }
            }
            
            if (!isDuplicate) {
                m_plugins.push_back(std::move(pluginInfo));
            }
        }
    }
}