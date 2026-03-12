import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const Starfield = () => {
  const mountRef = useRef(null);

  useEffect(() => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    mountRef.current.appendChild(renderer.domElement);

    // Textura arredondada
    const createCircleTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.beginPath();
      ctx.arc(32, 32, 30, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      return new THREE.CanvasTexture(canvas);
    };

    const circleTexture = createCircleTexture();

    // Geometria
    const starGeometry = new THREE.BufferGeometry();
    const starMaterial = new THREE.PointsMaterial({ 
      color: 0xffffff,
      size: 1.5,
      map: circleTexture,
      transparent: true,
      alphaTest: 0.2,
      opacity: 0.8,
      depthWrite: false,
    });

    const starCount = 5000;
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2000;     // X
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2000; // Y
      positions[i * 3 + 2] = Math.random() * -1000;        // Z (começam espalhadas no fundo)
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    camera.position.z = 0; // Câmera no centro

    const animate = () => {
      requestAnimationFrame(animate);

      const posAttribute = starGeometry.getAttribute('position');
      
      for (let i = 0; i < starCount; i++) {
        // Pegamos a posição Z atual da estrela
        let z = posAttribute.getZ(i);

        // Movemos a estrela em direção à câmera (sentido positivo do Z)
        z += 2.5; 

        // SE A ESTRELA PASSOU DA CÂMERA (z > 0)
        // Jogamos ela lá para o fundo (-1000) para recomeçar a viagem
        if (z > 0) {
          z = -1000;
        }

        posAttribute.setZ(i, z);
      }

      // Notificamos o Three.js que as posições mudaram para ele re-renderizar
      posAttribute.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (mountRef.current) mountRef.current.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className="starfield-bg" />;
};

export default Starfield;