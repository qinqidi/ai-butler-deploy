@echo off
chcp 65001 >nul
title AI技术管家 - 一键启动
powershell -ExecutionPolicy Bypass -File "%~dp0start.ps1"
pause
