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

    const clock = new THREE.Clock();
    const speedUnitsPerSecond = 80; // ajusta a velocidade global (mais baixo = mais lento)

    const animate = () => {
      requestAnimationFrame(animate);

      let delta = clock.getDelta(); // tempo em segundos desde o último frame
      // Protege contra frames muito grandes (ex: Alt+Tab lose/ganho de foco)
      if (delta > 0.08) delta = 0.08;
      const movement = speedUnitsPerSecond * delta;

      const posAttribute = starGeometry.getAttribute('position');
      
      for (let i = 0; i < starCount; i++) {
        // Pegamos a posição atual da estrela
        let x = posAttribute.getX(i);
        let y = posAttribute.getY(i);
        let z = posAttribute.getZ(i);

        // Movemos a estrela em direção à câmera (sentido positivo do Z)
        z += movement;

        // Pequeno desvio vertical para fluxo mais natural
        // (ajusta o movimento perceptual, evita artefatos de agrupamento na borda)
        y -= movement * 0.05;

        // Reseta as estrelas que passaram da câmera para o fundo
        if (z > 0) {
          z = -1000;
          x = (Math.random() - 0.5) * 2000;
          y = (Math.random() - 0.5) * 2000;
        }

        // Keep na faixa de Y para o fluxo vertical não sair do range
        if (y < -1000) y = 1000;

        posAttribute.setX(i, x);
        posAttribute.setY(i, y);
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