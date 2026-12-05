module.exports = function (config) {
  ['assets', '*.png', 'favicon.ico', 'site.webmanifest', 'robots.txt', 'sitemap.xml',
   'CNAME', '.nojekyll', 'calming-page.html'].forEach(p => config.addPassthroughCopy(p));
  config.ignores.add('calming-page.html');
  config.ignores.add('README.md');

  // Keep the same page addresses as before (about-me.html, not about-me/)
  config.addGlobalData('permalink', () => data => `${data.page.filePathStem}.html`);

  // Pages are plain HTML: leave their contents untouched
  return { htmlTemplateEngine: false };
};
