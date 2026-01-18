import { useRef, useMemo, useState } from 'react'
import * as THREE from 'three'
import { extend, useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createNoise2D } from 'simplex-noise'
import { EffectComposer, DepthOfField } from '@react-three/postprocessing'
import { useControls } from 'leva'

extend({ RoundedBoxGeometry })

const GRID_SIZE = 30
export default function Experience()
{
    const meshRef = useRef()
    const count = GRID_SIZE * GRID_SIZE
    const dummy = useMemo(() => new THREE.Object3D(), [])
    const noise2D = useMemo(() => createNoise2D(), [])
    const { colorA, colorB } = useControls({
        colorA: '#d1b29c',
        colorB: '#ff4555',
    })

    const colorAObj = useMemo(() => new THREE.Color(), [])
    const colorBObj = useMemo(() => new THREE.Color(), [])
    const tempColor = useMemo(() => new THREE.Color(), [])

    const planeRef = useRef()
    const [mousePosition] = useState(new THREE.Vector3())
    const [targetMousePosition] = useState(new THREE.Vector3())
    const [mouseVelocity] = useState(new THREE.Vector3())
    const tempVec3 = useMemo(() => new THREE.Vector3(), [])
    const displacement = useMemo(() => new THREE.Vector3(), [])

    useFrame((state, delta) => {
        const time = state.clock.elapsedTime
        
        // Update color objects from controls
        colorAObj.set(colorA)
        colorBObj.set(colorB)

        // Raycast to invisible plane
        if (planeRef.current) {
            state.raycaster.setFromCamera(state.mouse, state.camera)
            const intersects = state.raycaster.intersectObject(planeRef.current)
            if (intersects.length > 0) {
                // Clamp target position to grid area to prevent going off-screen
                const point = intersects[0].point
                point.x = Math.max(-16, Math.min(16, point.x))
                point.z = Math.max(-16, Math.min(16, point.z))
                targetMousePosition.copy(point)
            }
        }

        // Spring physics for bouncy movement
        displacement.copy(targetMousePosition).sub(mousePosition)
        
        // Apply stiffness (spring force)
        const stiffness = 100
        displacement.multiplyScalar(stiffness)
        
        // Apply damping (friction)
        const damping = 12
        displacement.addScaledVector(mouseVelocity, -damping)
        
        // Update velocity and position
        mouseVelocity.addScaledVector(displacement, delta)
        mousePosition.addScaledVector(mouseVelocity, delta)

        let i = 0
        for (let x = 0; x < GRID_SIZE; x++) {
            for (let z = 0; z < GRID_SIZE; z++) {
                const noise = noise2D(x * 0.1 + time * 0.1, z * 0.1 + time * 0.1)
                let y = noise * 0.4
                
                const xPos = (x - GRID_SIZE / 2 + 0.5) * 1.05
                const zPos = (z - GRID_SIZE / 2 + 0.5) * 1.05
                
                // Interaction with mouse
                const distToMouse = Math.sqrt(
                    Math.pow(xPos - mousePosition.x, 2) + 
                    Math.pow(zPos - mousePosition.z, 2)
                )
                
                const interactionRadius = 5
                if (distToMouse < interactionRadius) {
                    const force = (interactionRadius - distToMouse) / interactionRadius
                    y -= force
                }

                const yPos = Math.max(y, -0.65)

                dummy.position.set(xPos, yPos, zPos)
                dummy.updateMatrix()
                meshRef.current.setMatrixAt(i, dummy.matrix)
                
                // Color based on screen position
                tempVec3.set(xPos, yPos, zPos)
                tempVec3.project(state.camera) // Project to screen space (-1 to 1)

                // Calculate distance from center of screen (0,0)
                const screenDist = Math.sqrt(tempVec3.x * tempVec3.x + tempVec3.y * tempVec3.y)
                const colorFactor = Math.min(screenDist * 1.0, 1.0)

                tempColor.lerpColors(colorAObj, colorBObj, colorFactor)
                meshRef.current.setColorAt(i, tempColor)
                
                i++
            }
        }
        meshRef.current.instanceMatrix.needsUpdate = true
        meshRef.current.instanceColor.needsUpdate = true
    })

    return <>
        <directionalLight position={[10, 15, -10]} intensity={3.5} />
        <ambientLight intensity={3.5} />

        {/* Invisible plane for raycasting */}
        <mesh 
            ref={planeRef} 
            rotation={[-Math.PI / 2, 0, 0]} 
            position={[0, 0, 0]} 
            visible={false}
        >
            <planeGeometry args={[100, 100]} />
            <meshBasicMaterial />
        </mesh>

        <instancedMesh ref={meshRef} args={[null, null, count]}>
            <roundedBoxGeometry args={[1, 1, 1, 3, 0.15]} />
            <meshStandardMaterial roughness={0.4} metalness={0.0} />
        </instancedMesh>

        <EffectComposer>
            <DepthOfField 
                target={[0, 0, 0]} 
                focalLength={4.0} 
                bokehScale={10} 
                height={700}
            />
        </EffectComposer>

    </>
}
