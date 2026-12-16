import { Link } from 'react-router-dom'
import { Avatar, money } from '../../../shared/ui.jsx'

export default function DoctorCard({ doctor }) {
  return (
    <Link to={`/doctors/${doctor.id}`} className="panel group flex flex-col overflow-hidden transition-colors hover:border-leaf">
      <Avatar person={doctor} coat className="aspect-[5/4] w-full" />
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg group-hover:text-leaf">{doctor.name}</h3>
        <p className="text-sm text-muted">{doctor.speciality}</p>
        <p className="mt-3 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${doctor.available ? 'bg-leaf' : 'bg-muted/50'}`} />
            {doctor.available ? 'Taking bookings' : 'Not available'}
          </span>
          <span className="font-semibold">{money(doctor.fees)}</span>
        </p>
      </div>
    </Link>
  )
}
