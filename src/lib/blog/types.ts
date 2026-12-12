export type BlogSection = {
  heading: string;
  paragraphs: string[];
  link?: { href: string; label: string };
};

export type BlogPost = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  tags: string[];
  kicker?: string;
  summary: string;
  cover: { src: string; alt: string };
  figuresAsOf?: string; // YYYY-MM-DD
  sections: BlogSection[];
  /** The PDF's pages as images, read in a pop-up by anyone: /blog/<slug>/p-01.webp … p-NN.webp (pagePath). */
  pages?: number;
  pdf?: { file: string; downloadName: string; bytes: number }; // file lives in content/blog/pdfs
};
