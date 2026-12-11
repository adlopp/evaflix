export default function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {(name || '?').trim().charAt(0).toUpperCase()}
    </span>
  )
}
