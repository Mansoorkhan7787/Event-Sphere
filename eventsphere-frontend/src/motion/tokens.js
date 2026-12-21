export const motionTokens = {
  duration: {
    instant: 0.1,
    micro: 0.18,
    component: 0.28,
    section: 0.52,
    page: 0.42,
  },
  easing: {
    standard: [0.22, 1, 0.36, 1],
    exit: [0.4, 0, 1, 1],
  },
  spring: {
    type: 'spring',
    stiffness: 360,
    damping: 28,
    mass: 0.72,
  },
  distance: {
    component: 10,
    section: 24,
    page: 14,
  },
  stagger: 0.065,
}

export const pageTransition = {
  initial: { opacity: 0, y: motionTokens.distance.page },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: {
    duration: motionTokens.duration.page,
    ease: motionTokens.easing.standard,
  },
}
