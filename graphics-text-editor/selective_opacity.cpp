#include "graphics_wrapper.h"

struct OpacityZones {
    Rect text_area = {50, 50, 600, 400};     // Main editing area - opaque
    Rect sidebar = {0, 0, 50, 600};          // File tree - semi-transparent
    Rect toolbar = {0, 0, 800, 50};          // Top toolbar - semi-transparent
    Rect status = {0, 550, 800, 50};         // Status bar - semi-transparent
    
    float text_opacity = 1.0f;               // Fully opaque for reading
    float ui_opacity = 0.3f;                 // See-through for background access
} zones;

void GraphicsWrapper::render_selective_opacity() {
    // Semi-transparent UI elements (can see desktop through)
    Color ui_bg = {0.1f, 0.1f, 0.1f, zones.ui_opacity};
    
    drawRect(zones.sidebar, ui_bg);          // Sidebar
    drawRect(zones.toolbar, ui_bg);          // Toolbar  
    drawRect(zones.status, ui_bg);           // Status bar
    
    // Opaque text area (solid for reading/working)
    Color text_bg = {0.05f, 0.05f, 0.05f, zones.text_opacity};
    drawRect(zones.text_area, text_bg);
    
    // Text always fully opaque in work area
    Color text_color = {1.0f, 1.0f, 1.0f, 1.0f};
    for (auto& line : text_lines) {
        if (point_in_rect(line.pos, zones.text_area)) {
            drawText(line.text, line.pos, text_color);
        }
    }
}

void GraphicsWrapper::set_work_area_opacity(float opacity) {
    zones.text_opacity = opacity;
}

void GraphicsWrapper::set_ui_opacity(float opacity) {
    zones.ui_opacity = opacity;
}

bool GraphicsWrapper::point_in_rect(const Point& p, const Rect& r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}