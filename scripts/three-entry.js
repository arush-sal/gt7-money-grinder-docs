// The three.js symbols assets/js/desk.js uses; scripts/build-three.sh bundles only these (tree-shaken).
// desk.js starts using a new THREE.X: add X here and rebuild (the build checks the two lists match).
export {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color,
  CustomBlending, CylinderGeometry, DirectionalLight, Euler, ExtrudeGeometry, Float32BufferAttribute, Group,
  HalfFloatType, HemisphereLight, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PCFShadowMap, PerspectiveCamera, Plane,
  PlaneGeometry, PointLight, Quaternion, Raycaster, RepeatWrapping, Scene, ShaderMaterial, ShadowMaterial, Shape,
  SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, VideoTexture, WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
