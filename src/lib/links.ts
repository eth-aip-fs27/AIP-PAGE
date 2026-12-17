/**
 * Material this site serves as a file: PDFs under `public/slides/`, notebooks
 * under `public/exercises/`, ZIPs under `downloads/`. A click on one saves the
 * file on the participant's laptop.
 *
 * THE <a download> ATTRIBUTE IS SAME-ORIGIN ONLY. Browsers ignore it on a
 * cross-origin href, so it does nothing for a github.com or
 * raw.githubusercontent.com link: there GitHub decides, and it renders a PDF in
 * its own viewer and serves a notebook as `text/plain`. A file that has to
 * download is copied into `public/` and linked with deck() or exercise().
 */
export type DownloadKind = 'pdf' | 'notebook' | 'archive';

export function downloadKind(url: string): DownloadKind | null {
  // An absolute URL is another host, where the download attribute is ignored.
  // A colab() link ends in .ipynb and opens a Colab session, so the origin is
  // checked before the extension.
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) return null;
  const u = url.toLowerCase();
  if (u.endsWith('.pdf')) return 'pdf';
  if (u.endsWith('.ipynb')) return 'notebook';
  if (u.endsWith('.zip')) return 'archive';
  return null;
}
