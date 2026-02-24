// AR Scene Creator - Modular 3D scene generation for different environments
import * as THREE from 'three';

class ARSceneCreator {
  constructor() {
    this.scenes = {
      beach: {
        name: 'Beach Sunset',
        description: 'Calm waves and warm sunset',
        emoji: '🏖️',
        backgroundColor: 0xFFB347,
        ambientColor: 0xFFE5B4
      },
      forest: {
        name: 'Forest Clearing',
        description: 'Peaceful trees and nature sounds',
        emoji: '🌲',
        backgroundColor: 0x87CEEB,
        ambientColor: 0x90EE90
      },
      mountains: {
        name: 'Mountain Peak',
        description: 'Clear sky and vast views',
        emoji: '⛰️',
        backgroundColor: 0x87CEEB,
        ambientColor: 0xE0F6FF
      },
      stars: {
        name: 'Starry Night',
        description: 'Twinkling stars and aurora',
        emoji: '🌌',
        backgroundColor: 0x000428,
        ambientColor: 0x004e92
      },
      zen: {
        name: 'Zen Garden',
        description: 'Minimalist peace and calm',
        emoji: '🎋',
        backgroundColor: 0xF5F5DC,
        ambientColor: 0xE8E8D0
      },
      underwater: {
        name: 'Underwater',
        description: 'Gentle fish and coral reefs',
        emoji: '🐠',
        backgroundColor: 0x006994,
        ambientColor: 0x4A90E2
      }
    };
  }

  getScenes() {
    return this.scenes;
  }

  createScene(sceneType, threeScene) {
    console.log('Creating scene:', sceneType);
    if (!threeScene) return;

    const sceneConfig = this.scenes[sceneType];
    if (!sceneConfig) return;

    // Clear existing objects
    while (threeScene.children.length > 0) {
      threeScene.remove(threeScene.children[0]);
    }

    // Set background
    threeScene.background = new THREE.Color(sceneConfig.backgroundColor);

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(sceneConfig.ambientColor, 0.6);
    threeScene.add(ambientLight);

    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    threeScene.add(directionalLight);

    // Create scene-specific elements
    switch (sceneType) {
      case 'beach':
        this.createBeachScene(threeScene);
        break;
      case 'forest':
        this.createForestScene(threeScene);
        break;
      case 'mountains':
        this.createMountainScene(threeScene);
        break;
      case 'stars':
        this.createStarryScene(threeScene);
        break;
      case 'zen':
        this.createZenScene(threeScene);
        break;
      case 'underwater':
        this.createUnderwaterScene(threeScene);
        break;
    }
  }

  createBeachScene(scene) {
    // Sky gradient
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0xFFB347) },
        bottomColor: { value: new THREE.Color(0xFF6B6B) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(h, 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Ocean
    const oceanGeometry = new THREE.PlaneGeometry(100, 100, 64, 64);
    const vertices = oceanGeometry.attributes.position.array;
    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i];
      const y = vertices[i + 1];
      vertices[i + 2] = Math.sin(x * 0.1) * 0.3 + Math.cos(y * 0.1) * 0.3;
    }
    oceanGeometry.attributes.position.needsUpdate = true;
    oceanGeometry.computeVertexNormals();

    const oceanMaterial = new THREE.MeshStandardMaterial({
      color: 0x006994,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.9
    });
    const ocean = new THREE.Mesh(oceanGeometry, oceanMaterial);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -2;
    scene.add(ocean);

    // Sun
    const sunLight = new THREE.PointLight(0xFFAA00, 2, 100);
    sunLight.position.set(-15, 5, -25);
    scene.add(sunLight);

    const sunGeometry = new THREE.SphereGeometry(3, 32, 32);
    const sunMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFA500,
      emissive: 0xFFAA00,
      emissiveIntensity: 1
    });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.copy(sunLight.position);
    scene.add(sun);
  }

  createForestScene(scene) {
    // Sky
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0x87CEEB,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Ground
    const groundGeometry = new THREE.PlaneGeometry(100, 100, 32, 32);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x2D5016,
      roughness: 0.9
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    scene.add(ground);

    // Trees
    for (let i = 0; i < 30; i++) {
      const tree = this.createTree();
      const angle = (i / 30) * Math.PI * 2;
      const radius = 10 + Math.random() * 15;
      tree.position.set(
        Math.cos(angle) * radius,
        -2,
        Math.sin(angle) * radius
      );
      scene.add(tree);
    }

    scene.fog = new THREE.Fog(0x87CEEB, 10, 50);
  }

  createTree() {
    const tree = new THREE.Group();

    // Trunk
    const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.5, 4, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4A3728 });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 2;
    tree.add(trunk);

    // Foliage
    const foliageGeometry = new THREE.SphereGeometry(1.5, 8, 8);
    const foliageMaterial = new THREE.MeshStandardMaterial({ color: 0x228B22 });
    const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
    foliage.position.y = 4;
    tree.add(foliage);

    return tree;
  }

  createMountainScene(scene) {
    // Sky
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0x87CEEB,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Mountains
    for (let i = 0; i < 7; i++) {
      const height = 8 + i * 1.5;
      const mountainGeometry = new THREE.ConeGeometry(4 + i * 0.5, height, 6);
      const mountainMaterial = new THREE.MeshStandardMaterial({ color: 0x696969 });
      const mountain = new THREE.Mesh(mountainGeometry, mountainMaterial);
      mountain.position.set(i * 6 - 18, -2 + height / 2, -20 - i * 2);
      scene.add(mountain);
    }

    scene.fog = new THREE.Fog(0xE0F6FF, 15, 60);
  }

  createStarryScene(scene) {
    // Dark sky
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0x000428,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Stars
    const starGeometry = new THREE.BufferGeometry();
    const starVertices = [];
    
    for (let i = 0; i < 2000; i++) {
      const x = (Math.random() - 0.5) * 150;
      const y = (Math.random() - 0.5) * 150;
      const z = (Math.random() - 0.5) * 150;
      starVertices.push(x, y, z);
    }

    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));

    const starMaterial = new THREE.PointsMaterial({
      color: 0xFFFFFF,
      size: 0.15,
      transparent: true,
      opacity: 0.9
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);
  }

  createZenScene(scene) {
    // Sky
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0xF5F5DC,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Ground
    const groundGeometry = new THREE.PlaneGeometry(40, 40);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xE8E8D0 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    scene.add(ground);

    // Rocks
    for (let i = 0; i < 5; i++) {
      const rockGeometry = new THREE.DodecahedronGeometry(0.5, 1);
      const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x696969 });
      const rock = new THREE.Mesh(rockGeometry, rockMaterial);
      rock.position.set(
        (Math.random() - 0.5) * 10,
        -1.5,
        (Math.random() - 0.5) * 10
      );
      scene.add(rock);
    }
  }

  createUnderwaterScene(scene) {
    // Underwater gradient
    const skyGeometry = new THREE.SphereGeometry(100, 32, 32);
    const skyMaterial = new THREE.MeshBasicMaterial({
      color: 0x006994,
      side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);

    // Seafloor
    const floorGeometry = new THREE.PlaneGeometry(100, 100);
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x4A7C59 });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -5;
    scene.add(floor);

    // Add some coral-like structures
    for (let i = 0; i < 10; i++) {
      const coralGeometry = new THREE.ConeGeometry(0.5, 2, 6);
      const coralMaterial = new THREE.MeshStandardMaterial({ 
        color: Math.random() > 0.5 ? 0xFF6B6B : 0xFFB347 
      });
      const coral = new THREE.Mesh(coralGeometry, coralMaterial);
      coral.position.set(
        (Math.random() - 0.5) * 20,
        -4,
        (Math.random() - 0.5) * 20
      );
      scene.add(coral);
    }

    scene.fog = new THREE.Fog(0x006994, 10, 40);
  }
}

export default ARSceneCreator;
