cmake_minimum_required(VERSION 3.22.1)
project("aether_dsp")

add_library(
    aether_dsp
    SHARED
    aether_dsp.cpp
    jni_bridge.cpp
)

find_library(log-lib log)

target_link_libraries(
    aether_dsp
    ${log-lib}
)
