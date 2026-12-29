'use strict';
// node notes/build-volume.cjs with esbuild 0.25.12 and three 0.180.0 installed outside Pages.
const fs=require('node:fs'),path=require('node:path');
const esbuild=require('esbuild');
const lib=path.dirname(path.dirname(require.resolve('three')));
if(JSON.parse(fs.readFileSync(path.join(lib,'package.json'))).version!=='0.180.0'||esbuild.version!=='0.25.12')throw Error('Use the pinned build dependencies');
const license=fs.readFileSync(path.join(lib,'LICENSE'),'utf8');
const symbols=`Vector2 Vector3 Vector4 Quaternion Matrix3 Matrix4 Euler Box2 Box3 Spherical Sphere Color MathUtils Shape Path Curve CatmullRomCurve3 QuadraticBezierCurve3 CubicBezierCurve3 LineCurve3 CurvePath
  Scene PerspectiveCamera WebGLRenderer DirectionalLight HemisphereLight AmbientLight PointLight SpotLight Group Object3D Raycaster FogExp2
  Mesh InstancedMesh Sprite Points Line LineSegments LineLoop
  BufferGeometry BufferAttribute Float32BufferAttribute Uint16BufferAttribute Uint32BufferAttribute InstancedBufferAttribute
  BoxGeometry PlaneGeometry CircleGeometry CylinderGeometry ConeGeometry SphereGeometry TorusGeometry CapsuleGeometry RingGeometry ExtrudeGeometry ShapeGeometry LatheGeometry TubeGeometry IcosahedronGeometry DodecahedronGeometry EdgesGeometry
  Material MeshStandardMaterial MeshPhysicalMaterial MeshBasicMaterial MeshLambertMaterial MeshPhongMaterial LineBasicMaterial PointsMaterial SpriteMaterial ShaderMaterial ShadowMaterial
  CanvasTexture DataTexture Texture RepeatWrapping ClampToEdgeWrapping MirroredRepeatWrapping SRGBColorSpace LinearSRGBColorSpace NoColorSpace LinearFilter NearestFilter LinearMipmapLinearFilter
  EquirectangularReflectionMapping DoubleSide FrontSide BackSide AdditiveBlending NormalBlending PCFShadowMap BasicShadowMap PCFSoftShadowMap ACESFilmicToneMapping NeutralToneMapping NoToneMapping DynamicDrawUsage`.trim().split(/\s+/);
esbuild.buildSync({
  stdin:{contents:`export { ${symbols.join(',')} } from 'three';
   export {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
   export {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';`,resolveDir:path.dirname(lib)},
  bundle:true,format:'esm',minify:true,target:'es2020',legalComments:'none',charset:'utf8',
  banner:{js:'/*! three.js r180\n'+license+'*/'},
  outfile:path.join(__dirname,'../assets/academy/vendor/three-180.js')
});
