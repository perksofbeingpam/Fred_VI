"use client";

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Floating orbs/particles that move slowly
function FloatingOrbs({ count = 50 }) {
    const mesh = useRef<THREE.InstancedMesh>(null);
    const dummy = useMemo(() => new THREE.Object3D(), []);

    // Generate random positions and velocities
    const particles = useMemo(() => {
        return Array.from({ length: count }, () => ({
            position: [
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 10 - 5
            ],
            velocity: [
                (Math.random() - 0.5) * 0.002,
                (Math.random() - 0.5) * 0.002,
                0
            ],
            scale: Math.random() * 0.3 + 0.1
        }));
    }, [count]);

    useFrame((state) => {
        if (!mesh.current) return;

        particles.forEach((particle, i) => {
            // Gentle floating motion
            particle.position[0] += particle.velocity[0];
            particle.position[1] += particle.velocity[1] + Math.sin(state.clock.elapsedTime * 0.5 + i) * 0.001;

            // Wrap around edges
            if (particle.position[0] > 10) particle.position[0] = -10;
            if (particle.position[0] < -10) particle.position[0] = 10;
            if (particle.position[1] > 10) particle.position[1] = -10;
            if (particle.position[1] < -10) particle.position[1] = 10;

            dummy.position.set(
                particle.position[0],
                particle.position[1],
                particle.position[2]
            );
            dummy.scale.setScalar(particle.scale + Math.sin(state.clock.elapsedTime + i) * 0.05);
            dummy.updateMatrix();
            mesh.current!.setMatrixAt(i, dummy.matrix);
        });

        mesh.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
            <sphereGeometry args={[1, 16, 16]} />
            <meshBasicMaterial
                color="#4a7c59"
                transparent
                opacity={0.15}
            />
        </instancedMesh>
    );
}

// Gentle gradient plane in background
function GradientPlane() {
    const mesh = useRef<THREE.Mesh>(null);

    useFrame((state) => {
        if (mesh.current) {
            mesh.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.1) * 0.02;
        }
    });

    return (
        <mesh ref={mesh} position={[0, 0, -15]} scale={[40, 40, 1]}>
            <planeGeometry args={[1, 1, 1, 1]} />
            <meshBasicMaterial color="#f5f0e8" transparent opacity={0.5} />
        </mesh>
    );
}

export default function ZenBackground() {
    return (
        <div className="fixed inset-0 -z-10 pointer-events-none">
            {/* Base gradient */}
            <div
                className="absolute inset-0"
                style={{
                    background: `
            radial-gradient(ellipse at 20% 80%, rgba(74, 124, 89, 0.15) 0%, transparent 50%),
            radial-gradient(ellipse at 80% 20%, rgba(139, 90, 43, 0.1) 0%, transparent 50%),
            radial-gradient(ellipse at 50% 50%, rgba(255, 215, 0, 0.05) 0%, transparent 70%),
            linear-gradient(135deg, #faf8f5 0%, #f0ebe3 50%, #e8e0d5 100%)
          `
                }}
            />

            {/* WebGL Canvas */}
            <Canvas
                camera={{ position: [0, 0, 10], fov: 60 }}
                style={{ background: 'transparent' }}
                dpr={[1, 2]}
            >
                <ambientLight intensity={0.5} />
                <GradientPlane />
                <FloatingOrbs count={30} />
            </Canvas>
        </div>
    );
}
