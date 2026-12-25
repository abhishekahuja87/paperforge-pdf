import { POSTER_SAMPLE_PHOTOS } from '../../config/posterSamples';

/**
 * One of the bundled sample photos (from Pexels, the same ones the poster maker shows) as a File, so a photo tool can
 * be tried without a picture of one's own. Nothing is downloaded from another site.
 */
export async function samplePhotoFile(index = 0, name = 'sample-photo.jpg'): Promise<File> {
  const url = POSTER_SAMPLE_PHOTOS[index % POSTER_SAMPLE_PHOTOS.length]!;
  const blob = await (await fetch(url)).blob();
  return new File([blob], name, { type: blob.type || 'image/jpeg' });
}
