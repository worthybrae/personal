export interface ArtPiece {
  slug: string;
  name: string;
  description: string;
  summary: string;
  videoUrl?: string;
  imageUrl?: string;
  githubUrl?: string;
  tech: string[];
}

export const ART_PIECES: ArtPiece[] = [
  {
    slug: 'ai-architecture',
    name: 'AI ARCHITECTURE',
    description: 'STYLEGAN-GENERATED ARCHITECTURAL SPACES',
    summary: 'A StyleGAN-based exploration of architectural design using machine learning to generate and manipulate architectural spaces. The model was trained on 447 curated architectural images collected via an automated Selenium scraping system, all standardized to 512x512 resolution. Training used StyleGAN2-ADA for approximately 24 hours with data augmentation to compensate for the small dataset size. The video above demonstrates the "flesh digression" technique — a novel latent space interpolation method that follows curved paths through the model\'s learned representation, creating organic transformations between architectural forms rather than simple linear blends. The generated spaces exist between human design and machine learning, challenging traditional notions of architectural authorship.',
    videoUrl: 'https://portfolio-worthy.s3.us-east-1.amazonaws.com/flesh_digression.mp4',
    githubUrl: 'https://github.com/worthybrae/AI-Architecture',
    tech: ['StyleGAN2-ADA', 'PyTorch', 'Python', 'Selenium'],
  },
  {
    slug: 'livestream-art',
    name: 'LIVESTREAM ART',
    description: 'A LIVE PAINTING OF ABBEY ROAD',
    summary: 'An ongoing digital painting of Abbey Road, made from a live camera feed. Brush marks follow movement through the street and are revised as people, cars, and light change.',
    videoUrl: '/media/livestream/stream.mp4',
    githubUrl: 'https://github.com/worthybrae/livestream-morphing',
    tech: ['Rust', 'Python', 'OpenCV', 'FFmpeg', 'HLS'],
  },
  {
    slug: 'lava-lamp',
    name: 'LAVA LAMP',
    description: 'A LAVA LAMP BEHIND THE CHAT',
    summary: 'A pixel-art lava lamp made as a backdrop for Claude Code, drawn live here on the GPU. Two waxes of any colour, one pooled at the bottom and one gathered along the top, rise and sink as solid blobs lit from the bulb below, in hard-edged pixels and ordered dithering with no blur, so the chat stays easy to read over it. In Claude each chat gets two random waxes, the lamp runs hotter while Claude works and warms up the more you talk, and the waxes mix as the chat goes on. Here they pour in apart and mix the longer you watch.',
    githubUrl: 'https://github.com/worthybrae/lava-lamp',
    tech: ['TypeScript', 'WebGL', 'GLSL', 'OKLCH'],
  },
];

export function getArtPiece(slug: string): ArtPiece | undefined {
  return ART_PIECES.find((a) => a.slug === slug);
}
