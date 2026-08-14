const { app, screen } = require("electron");
app.whenReady().then(() => {
  const wa = screen.getPrimaryDisplay().workAreaSize;
  const bounds = screen.getPrimaryDisplay().bounds;
  console.log("workArea:", JSON.stringify(wa));
  console.log("bounds:", JSON.stringify(bounds));
  app.quit();
});
