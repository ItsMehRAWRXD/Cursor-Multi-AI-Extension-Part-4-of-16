cmake_minimum_required(VERSION 3.25)

# Find Google Test
find_package(GTest QUIET)

if(GTest_FOUND)
    # Create test executable
    add_executable(NativeIDE_Tests
        test_editor.cpp
    )
    
    target_link_libraries(NativeIDE_Tests 
        GTest::gtest 
        GTest::gtest_main
        ${PLATFORM_LIBS}
    )
    
    target_include_directories(NativeIDE_Tests PRIVATE 
        ${CMAKE_SOURCE_DIR}/include
        ${CMAKE_SOURCE_DIR}/src
    )
    
    # Register tests with CTest
    add_test(NAME EditorTests COMMAND NativeIDE_Tests)
    
    # Copy test data if needed
    # file(COPY test_data DESTINATION ${CMAKE_CURRENT_BINARY_DIR})
else()
    message(STATUS "Google Test not found, skipping tests")
endif()