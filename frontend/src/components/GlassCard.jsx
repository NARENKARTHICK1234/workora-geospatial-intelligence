import { motion } from 'framer-motion';

export default function GlassCard({
  children,
  className = '',
  hover = false,
  delay = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`glass-panel rounded-2xl ${hover ? 'glass-panel-hover' : ''} ${className}`}
    >
      {children}
    </motion.div>
  );
}
