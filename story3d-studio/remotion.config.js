import { Config } from "@remotion/cli/config";

// Optimized for Ryzen 7 + RTX 3050 (4GB VRAM) + 16GB RAM + Windows 11
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setConcurrency(1);
Config.setChromiumOpenGlRenderer("angle");
Config.setOverwriteOutput(true);
Config.setTimeoutInMilliseconds(120000);
