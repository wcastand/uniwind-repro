# Uniwind rc.6 — Circular dependency with react-native-reanimated

Minimal reproduction for https://github.com/uni-stack/uniwind/issues/463

## Setup

```bash
bun install
npx expo prebuild --clean
npx expo run:ios
```

## Expected

App renders normally.

## Actual

Crash on startup:

```
[runtime not ready]: TypeError: Cannot read property 'CurvedTransition' of undefined
```

## Root Cause

Uniwind's metro `nativeResolver` redirects all `require('react-native')` calls to `uniwind/components` — **except** when the requesting module is inside `/react-native/` (the `isFromReactNative` check).

The problem: `react-native-reanimated` lives at `/react-native-reanimated/`, which does **not** match the `/react-native/` check. So when reanimated internally does `require('react-native')` to get `View`, it gets redirected to `uniwind/components`.

This creates a circular dependency:

```
1. App entry → require('react-native-reanimated')
2. Reanimated initializes → src/component/View.ts → require('react-native')
3. Metro resolver redirects → uniwind/components
4. uniwind/components View getter → core/native/store.ts
5. store.ts → require('react-native-reanimated')  ← CIRCULAR (reanimated not done initializing)
6. Metro returns partial module → _layoutReanimation is undefined
7. CurvedTransition access → TypeError
```

## The bug (dist/metro/index.cjs line 86)

```js
const isFromReactNative = context.originModulePath.includes(`${sep}react-native${sep}`)
```

This matches `/react-native/` but **not** `/react-native-reanimated/`.

## Workaround

Override the resolver after `withUniwindConfig` to bypass the redirect for reanimated:

```js
const finalConfig = withUniwindConfig(wrapWithReanimatedMetroConfig(config), { ... })

const uniwindResolveRequest = finalConfig.resolver.resolveRequest
finalConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName === "react-native" &&
    context.originModulePath.includes("/react-native-reanimated/")
  ) {
    return context.resolveRequest(context, moduleName, platform)
  }
  return uniwindResolveRequest(context, moduleName, platform)
}

module.exports = finalConfig
```
