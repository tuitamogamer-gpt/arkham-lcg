// The smoke test exercises offline card frames. Keep every local request and
// console error visible while supplying an undecodable body for remote art.
export async function withoutRemoteArt(tab, baseUrl) {
  await tab.route("**/*", (route) => {
    const request = route.request();
    if (
      request.resourceType() === "image" &&
      /^https?:/.test(request.url()) &&
      new URL(request.url()).origin !== new URL(baseUrl).origin
    )
      return route.fulfill({
        status: 200,
        contentType: "image/png",
        body: Buffer.alloc(0),
      });
    return route.continue();
  });
}
