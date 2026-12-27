import { useGLTF } from '@react-three/drei'
import { TextureLoader } from 'three'

type ExtendLoader = NonNullable<Parameters<typeof useGLTF.preload>[3]>
type LoaderPlugin = Parameters<Parameters<ExtendLoader>[0]['register']>[0]

/**
 * Reads the pictures inside a model file as ordinary images. Left to itself the loader makes image bitmaps, unless the
 * browser calls itself Safari. Browsers inside iPhone apps run on Safari's engine without saying so, and that engine
 * empties bitmaps when its graphics process dies: the library would come back black.
 */
const ordinaryImages: LoaderPlugin = (parser) => {
  parser.textureLoader = new TextureLoader()
  // The loader wants a name, though its types do not know one.
  const plugin: ReturnType<LoaderPlugin> & { name: string } = { name: 'ordinary-images' }
  return plugin
}

const extendLoader: ExtendLoader = (loader) => {
  loader.register(ordinaryImages)
}

/** A model file, loaded once however many scenes show it. */
export const useModel = (url: string) => useGLTF(url, true, true, extendLoader)

/** Starts loading a model before the scene that shows it is up. */
export const preloadModel = (url: string) => useGLTF.preload(url, true, true, extendLoader)
