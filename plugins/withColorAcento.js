const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

// Alertas de Android con la marca: botones en café (toma "primaryColor" de app.json) y siempre en claro.
// La app solo tiene modo claro; con el tema DayNight, el café quedaría ilegible sobre la alerta oscura.
module.exports = (config) =>
  withAndroidStyles(config, (c) => {
    c.modResults = AndroidConfig.Styles.assignStylesValue(c.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'colorAccent',
      value: '@color/colorPrimary',
    });
    const tema = c.modResults.resources.style.find((s) => s.$.name === 'AppTheme');
    tema.$.parent = 'Theme.AppCompat.Light.NoActionBar';
    return c;
  });
