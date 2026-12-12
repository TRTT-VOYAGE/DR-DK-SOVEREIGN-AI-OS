cmake_minimum_required(VERSION 3.22.1)
project(drdk_android_jni C)

get_filename_component(DRDK_NATIVE_CORE_DIR
    "${CMAKE_CURRENT_LIST_DIR}/../../../../../../c" ABSOLUTE)

add_library(drdk_android_jni SHARED
    drdk_jni_bridge.c
    "${DRDK_NATIVE_CORE_DIR}/drdk_native_core.c")

target_include_directories(drdk_android_jni PRIVATE "${DRDK_NATIVE_CORE_DIR}")
target_compile_features(drdk_android_jni PRIVATE c_std_11)
target_compile_definitions(drdk_android_jni PRIVATE DRDK_NATIVE_CORE_BUILD=1)
set_target_properties(drdk_android_jni PROPERTIES C_EXTENSIONS OFF)

if(MSVC)
    target_compile_options(drdk_android_jni PRIVATE /W4 /WX)
else()
    target_compile_options(drdk_android_jni PRIVATE -Wall -Wextra -Werror -pedantic)
endif()
