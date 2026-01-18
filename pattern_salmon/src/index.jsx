import './style.css'
import ReactDOM from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import Experience from './Experience.jsx'

const root = ReactDOM.createRoot(document.querySelector('#root'))

root.render(
    <Canvas
        orthographic
        camera={ {
            fov: 45,
            near: 0.1,
            far: 2000,
            position: [ 100, 100, 100 ],
            zoom: 90
        } }
    >
        <Experience />
    </Canvas>
)