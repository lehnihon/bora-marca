import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** Lado maior enviado: mantém o JPEG bem abaixo do limite de 5 MB da API. */
const MAX_SIDE = 2048;

/**
 * Foto da galeria pelo seletor do sistema (não pede permissão). A cópia local é reduzida e salva em
 * JPEG, o que resolve HEIC e orientação e descarta EXIF. `null` se a pessoa desistir.
 */
export async function pickPhoto(onPicked?: () => void): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  onPicked?.();
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > MAX_SIDE) {
    context.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await context.renderAsync();
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 })).uri;
}
