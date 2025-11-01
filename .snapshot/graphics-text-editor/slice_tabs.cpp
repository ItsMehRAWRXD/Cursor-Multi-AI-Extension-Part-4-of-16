#include "graphics_wrapper.h"
#include <vector>

struct SliceTab {
    Point slice_start, slice_end;
    std::string content;
    Point position;
    bool pinned = false;
    Color color;
};

struct SliceSystem {
    std::vector<SliceTab> tabs;
    bool slicing = false;
    Point slice_current;
    Point slice_origin;
} slicer;

void GraphicsWrapper::handle_slice_gesture(Point start, Point end, bool complete) {
    if (!complete) {
        // Drawing slice line
        slicer.slicing = true;
        slicer.slice_current = end;
        if (slicer.slice_origin.x == 0) slicer.slice_origin = start;
        
        // Draw slice line
        drawLine(slicer.slice_origin, end, {1.0f, 0.5f, 0.0f, 0.8f});
        return;
    }
    
    // Complete slice - create tab
    SliceTab tab;
    tab.slice_start = start;
    tab.slice_end = end;
    tab.content = extract_text_along_slice(start, end);
    tab.position = {end.x + 20, end.y};  // Float near slice end
    tab.color = {0.9f, 0.9f, 0.6f, 0.8f};  // Post-it yellow
    
    slicer.tabs.push_back(tab);
    slicer.slicing = false;
    slicer.slice_origin = {0, 0};
}

void GraphicsWrapper::render_slice_tabs() {
    for (auto& tab : slicer.tabs) {
        // Draw post-it style tab
        Rect tab_rect = {tab.position.x, tab.position.y, 150, 100};
        drawRect(tab_rect, tab.color);
        
        // Draw folded corner
        glBegin(GL_TRIANGLES);
        glColor4f(tab.color.r - 0.1f, tab.color.g - 0.1f, tab.color.b, tab.color.a);
        glVertex2f(tab_rect.x + tab_rect.w - 20, tab_rect.y);
        glVertex2f(tab_rect.x + tab_rect.w, tab_rect.y);
        glVertex2f(tab_rect.x + tab_rect.w, tab_rect.y + 20);
        glEnd();
        
        // Draw sliced content
        drawText(tab.content, {tab.position.x + 5, tab.position.y + 15}, {0.2f, 0.2f, 0.2f, 1.0f});
        
        // Pin indicator
        if (tab.pinned) {
            drawRect({tab.position.x + 130, tab.position.y + 5, 10, 10}, {1.0f, 0.2f, 0.2f, 1.0f});
        }
    }
}

std::string GraphicsWrapper::extract_text_along_slice(Point start, Point end) {
    // Extract text content intersected by slice line
    return "Sliced text...";  // Simplified
}

void GraphicsWrapper::pin_tab(int tab_index) {
    if (tab_index < slicer.tabs.size()) {
        slicer.tabs[tab_index].pinned = !slicer.tabs[tab_index].pinned;
    }
}