#!/bin/bash
# Script to capture full Gradle build error
cd /Users/zuse/Desktop/lerno-application/android
./gradlew app:assembleDebug --stacktrace --info 2>&1 | tee /Users/zuse/Desktop/lerno-application/.cursor/build-error.log
