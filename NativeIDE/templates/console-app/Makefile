# Simple Makefile for {{PROJECT_NAME}}

# Compiler settings
CXX = g++
CXXFLAGS = -std=c++17 -Wall -Wextra -O2 -static -static-libgcc -static-libstdc++

# Target executable
TARGET = {{PROJECT_NAME}}.exe

# Source files
SOURCES = main.cpp

# Object files
OBJECTS = $(SOURCES:.cpp=.o)

# Default target
all: $(TARGET)

# Build target
$(TARGET): $(OBJECTS)
	$(CXX) $(OBJECTS) -o $(TARGET) $(CXXFLAGS)

# Compile source files
%.o: %.cpp
	$(CXX) -c $< -o $@ $(CXXFLAGS)

# Clean build artifacts
clean:
	rm -f $(OBJECTS) $(TARGET)

# Run the program
run: $(TARGET)
	./$(TARGET)

# Install (copy to system directory)
install: $(TARGET)
	cp $(TARGET) /usr/local/bin/

.PHONY: all clean run install