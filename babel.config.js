module.exports = function(api) {
  api.cache(true);
  return {
    presets: [
      'babel-preset-expo'  // This is a preset
    ],
    plugins: [
      '@babel/plugin-transform-class-static-block', // This is a plugin
      ["module-resolver", {
        "alias": {
          "@Data": "./src/data",
          "@Components": "./src/components",
          "@Modal": "./src/components/modals",
          "@Icons": "./src/components/icons",
          "@Utils": "./src/utils",
          "@Rest": "./src/utils/api/rest",
          "@GraphQl": "./src/utils/api/graphql",
          "@Stack": "./src/screens/Stack",
          "@Tab": "./src/screens/Tab",
          "@Redux": "./src/redux",
          "@Assets": "./assets",
          "@Interfaces": "./src/interfaces",
          "@Locales": "./src/locales",
          "@Styles": "./src/styles"
        },
        "extensions": [
          ".js",
          ".jsx",
          ".ts",
          ".tsx",
        ]
      }],
      'react-native-reanimated/plugin',
    ],
  };
};