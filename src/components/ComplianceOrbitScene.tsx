import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

interface AnimatedNode {
  mesh: THREE.Object3D
  baseY: number
  speed: number
  offset: number
  tilt: number
}

const sceneColors = {
  ink: 0x23183c,
  panel: 0xfcfbff,
  line: 0xd8ccef,
  signal: 0x6b24d1,
  amber: 0xbf7a19,
  alert: 0xc14a68,
  glow: 0xf2ebff,
}

const createCard = (
  accent: number,
  width = 1.02,
  height = 1.35,
): { group: THREE.Group; disposables: Array<THREE.BufferGeometry | THREE.Material> } => {
  const group = new THREE.Group()
  const disposables: Array<THREE.BufferGeometry | THREE.Material> = []

  const cardGeometry = new THREE.BoxGeometry(width, height, 0.08)
  const cardMaterial = new THREE.MeshStandardMaterial({
    color: sceneColors.panel,
    metalness: 0.04,
    roughness: 0.32,
  })
  const card = new THREE.Mesh(cardGeometry, cardMaterial)
  group.add(card)
  disposables.push(cardGeometry, cardMaterial)

  const barGeometry = new THREE.BoxGeometry(width * 0.72, 0.08, 0.04)
  const barMaterial = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.08,
    roughness: 0.28,
  })
  const topBar = new THREE.Mesh(barGeometry, barMaterial)
  topBar.position.set(0, height * 0.3, 0.055)
  group.add(topBar)
  disposables.push(barGeometry, barMaterial)

  for (let index = 0; index < 3; index += 1) {
    const lineGeometry = new THREE.BoxGeometry(width * 0.68, 0.04, 0.02)
    const lineMaterial = new THREE.MeshStandardMaterial({
      color: sceneColors.line,
      metalness: 0.02,
      roughness: 0.5,
    })
    const line = new THREE.Mesh(lineGeometry, lineMaterial)
    line.position.set(0, height * 0.08 - index * 0.18, 0.055)
    group.add(line)
    disposables.push(lineGeometry, lineMaterial)
  }

  const sealGeometry = new THREE.CylinderGeometry(0.13, 0.13, 0.04, 24)
  const sealMaterial = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.2,
    roughness: 0.28,
  })
  const seal = new THREE.Mesh(sealGeometry, sealMaterial)
  seal.rotation.x = Math.PI / 2
  seal.position.set(width * 0.24, -height * 0.31, 0.07)
  group.add(seal)
  disposables.push(sealGeometry, sealMaterial)

  return { group, disposables }
}

const createStatusTile = (
  accent: number,
  width = 0.62,
  height = 0.3,
): { mesh: THREE.Mesh; disposables: Array<THREE.BufferGeometry | THREE.Material> } => {
  const tileGeometry = new THREE.BoxGeometry(width, height, 0.12)
  const tileMaterial = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.16,
    roughness: 0.3,
  })
  const mesh = new THREE.Mesh(tileGeometry, tileMaterial)

  return { mesh, disposables: [tileGeometry, tileMaterial] }
}

const ComplianceOrbitScene = () => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const container = containerRef.current

    if (!container) {
      return
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let frameId = 0
    let scrollTilt = 0
    const disposables: Array<THREE.BufferGeometry | THREE.Material> = []
    const animatedNodes: AnimatedNode[] = []
    let cleanupScene: (() => void) | undefined
    let fallbackTimer = 0

    try {
      const scene = new THREE.Scene()
      scene.background = null
      scene.fog = new THREE.Fog(sceneColors.glow, 5, 11)

      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.1
      renderer.domElement.style.display = 'block'
      renderer.domElement.setAttribute('aria-hidden', 'true')
      container.appendChild(renderer.domElement)

      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
      camera.position.set(0, 1.15, 5.7)

      const ambientLight = new THREE.AmbientLight(0xffffff, 1.2)
      const keyLight = new THREE.DirectionalLight(0xffffff, 1.4)
      keyLight.position.set(3.4, 4.2, 4.6)
      const fillLight = new THREE.PointLight(0xe2cbff, 12, 16)
      fillLight.position.set(-2.6, 0.4, 2.8)
      const warmLight = new THREE.PointLight(0xffdcc8, 6, 14)
      warmLight.position.set(2.2, -1.2, 1.5)
      scene.add(ambientLight, keyLight, fillLight, warmLight)

      const root = new THREE.Group()
      root.rotation.x = 0.42
      scene.add(root)

      const ringGeometry = new THREE.TorusGeometry(1.9, 0.06, 18, 120)
      const ringMaterial = new THREE.MeshStandardMaterial({
        color: sceneColors.ink,
        metalness: 0.26,
        roughness: 0.3,
      })
      const ring = new THREE.Mesh(ringGeometry, ringMaterial)
      ring.rotation.x = Math.PI / 2
      root.add(ring)
      disposables.push(ringGeometry, ringMaterial)

      const haloGeometry = new THREE.TorusGeometry(2.18, 0.02, 12, 120)
      const haloMaterial = new THREE.MeshBasicMaterial({
        color: sceneColors.signal,
        transparent: true,
        opacity: 0.35,
      })
      const halo = new THREE.Mesh(haloGeometry, haloMaterial)
      halo.rotation.x = Math.PI / 2
      root.add(halo)
      disposables.push(haloGeometry, haloMaterial)

      const cards = [
        { accent: sceneColors.signal, radius: 1.72, angle: 0.28 },
        { accent: sceneColors.amber, radius: 1.68, angle: 2.18 },
        { accent: sceneColors.alert, radius: 1.82, angle: 4.15 },
      ]

      cards.forEach((definition, index) => {
        const { group, disposables: cardDisposables } = createCard(definition.accent)
        const x = Math.cos(definition.angle) * definition.radius
        const z = Math.sin(definition.angle) * definition.radius
        const y = index === 1 ? -0.22 : 0.12
        group.position.set(x, y, z)
        group.lookAt(0, 0.1, 0)
        group.rotation.z = index === 2 ? -0.08 : 0.08
        root.add(group)
        animatedNodes.push({
          mesh: group,
          baseY: y,
          speed: 0.8 + index * 0.14,
          offset: index * 1.3,
          tilt: 0.08 + index * 0.03,
        })
        disposables.push(...cardDisposables)
      })

      const tiles = [
        { accent: sceneColors.signal, x: -2.05, y: 0.64, z: -0.3 },
        { accent: sceneColors.amber, x: 1.95, y: 0.18, z: 0.42 },
        { accent: sceneColors.alert, x: -0.4, y: -1.02, z: 1.04 },
      ]

      tiles.forEach((definition, index) => {
        const { mesh, disposables: tileDisposables } = createStatusTile(definition.accent)
        mesh.position.set(definition.x, definition.y, definition.z)
        mesh.rotation.y = definition.x > 0 ? -0.38 : 0.38
        mesh.rotation.x = 0.24
        root.add(mesh)
        animatedNodes.push({
          mesh,
          baseY: definition.y,
          speed: 1.05 + index * 0.18,
          offset: index * 1.7,
          tilt: 0.1,
        })
        disposables.push(...tileDisposables)
      })

      const particleGeometry = new THREE.SphereGeometry(0.05, 10, 10)
      const particleMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe8d5ff,
        emissiveIntensity: 0.34,
      })
      for (let index = 0; index < 12; index += 1) {
        const particle = new THREE.Mesh(particleGeometry, particleMaterial)
        const angle = (index / 12) * Math.PI * 2
        const radius = 2.45 + (index % 3) * 0.08
        particle.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle * 1.6) * 0.35,
          Math.sin(angle) * radius,
        )
        root.add(particle)
        animatedNodes.push({
          mesh: particle,
          baseY: particle.position.y,
          speed: 1.2 + index * 0.03,
          offset: index * 0.45,
          tilt: 0,
        })
      }
      disposables.push(particleGeometry, particleMaterial)

      const resize = () => {
        const width = container.clientWidth
        const height = container.clientHeight
        renderer.setSize(width, height)
        camera.aspect = width / Math.max(height, 1)
        camera.updateProjectionMatrix()
      }

      const resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(container)
      resize()

      const handleScroll = () => {
        scrollTilt = Math.min(window.scrollY / 1200, 1)
      }

      window.addEventListener('scroll', handleScroll, { passive: true })

      const renderScene = (time: number) => {
        const seconds = time * 0.001
        root.rotation.y = seconds * 0.22
        root.rotation.x = 0.38 + scrollTilt * 0.24 + Math.sin(seconds * 0.38) * 0.025
        halo.scale.setScalar(1 + Math.sin(seconds * 0.6) * 0.03)

        animatedNodes.forEach((node) => {
          node.mesh.position.y = node.baseY + Math.sin(seconds * node.speed + node.offset) * 0.08
          if (node.tilt > 0) {
            node.mesh.rotation.z += Math.sin(seconds * node.speed + node.offset) * 0.0009
          }
        })

        renderer.render(scene, camera)

        if (!reducedMotion) {
          frameId = window.requestAnimationFrame(renderScene)
        }
      }

      renderer.render(scene, camera)

      if (!reducedMotion) {
        frameId = window.requestAnimationFrame(renderScene)
      }

      cleanupScene = () => {
        if (frameId) {
          window.cancelAnimationFrame(frameId)
        }

        window.removeEventListener('scroll', handleScroll)
        resizeObserver.disconnect()
        renderer.dispose()
        disposables.forEach((item) => item.dispose())
        container.innerHTML = ''
      }
    } catch {
      fallbackTimer = window.setTimeout(() => {
        setFallback(true)
      }, 0)
    }

    return () => {
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer)
      }

      cleanupScene?.()
    }
  }, [])

  if (fallback) {
    return (
      <div className="flex h-[320px] w-full items-center justify-center rounded-[1.6rem] border border-[var(--line)] bg-[rgba(255,255,255,0.66)] sm:h-[340px] xl:h-[360px]">
        <div className="grid gap-3 text-center">
          <div className="flex items-center justify-center gap-3">
            <span className="h-3.5 w-3.5 rounded-full bg-[var(--signal)]" />
            <span className="h-3.5 w-3.5 rounded-full bg-[var(--amber)]" />
            <span className="h-3.5 w-3.5 rounded-full bg-[var(--alert)]" />
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
            Clear, watch, blocked
          </p>
        </div>
      </div>
    )
  }

  return <div className="h-[320px] w-full sm:h-[340px] xl:h-[360px]" ref={containerRef} />
}

export default ComplianceOrbitScene
