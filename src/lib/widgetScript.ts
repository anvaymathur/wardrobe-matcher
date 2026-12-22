/** The iPhone widget: a short script for the Scriptable app that shows the
 * picture from our private address. */
export function scriptableWidget(pictureUrl: string, appUrl: string): string {
  return `// Wardrobe: today's outfit
// Keep this private: the address below shows your outfits.
const PICTURE = ${JSON.stringify(pictureUrl)};
const size = { small: "small", large: "large" }[config.widgetFamily] ?? "medium";

const widget = new ListWidget();
widget.url = ${JSON.stringify(`${appUrl}/week`)};
widget.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
try {
  const request = new Request(PICTURE + "&size=" + size);
  request.timeoutInterval = 20;
  widget.backgroundImage = await request.loadImage();
} catch (error) {
  widget.addText("Couldn't load your outfit. It will try again soon.");
}

if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
`;
}
