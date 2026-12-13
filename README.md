# Kemono Neon Room

32-Layer Live2D Audio-Reactive Wallpaper Engine with optical motion blur, cinematic anamorphic film pipeline, hierarchical spring physics, and kinetic lyrics.

## Wallpaper Engine

This is a web wallpaper for Wallpaper Engine (`index.html` + `project.json`).

1. Copy this folder to `.../wallpaper_engine/projects/myprojects/kemono-neon-room`
2. Open Wallpaper Engine and select "Kemono Neon Room"

## Aurora lighting

Select **Cực quang** in the graphics panel for a wide shot of the main room. The aurora moves to the bass, and the wing lights respond to higher frequencies. Move the pointer over the scene to guide the blue butterfly. It returns to its path after a few seconds of inactivity.

- **Cực quang · Phòng chính** controls the sky, reflected light and framing. Select **Night** to return to the previous look.
- Turn off particles to hide the butterflies. Reduced motion holds the sky and wings still.
- The GPU renderer diffuses highlights at three resolutions. Software rendering skips these extra passes.
- Existing saved presets retain their previous lighting. New profiles start with Aurora.

Run the tests with `node --test src/*.test.ts` on Node 24.

## Run Locally (preview)

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`
