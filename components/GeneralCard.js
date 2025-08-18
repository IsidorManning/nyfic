import Link from 'next/link';

export const GeneralCard = ({ title, description, href, icon }) => (
  <Link href={href} className="group block">
    <div className="h-full p-6 rounded-lg border border-theme bg-black hover:bg-black transition-all duration-300 transform hover:scale-[1.02]">
      <div className="flex flex-col h-full">
        <div className="mb-4 text-pink-3 text-[50px] group-hover:text-white transition-colors duration-300">
          {icon}
        </div>
        <h3 className="text-xl font-semibold mb-2 text-white group-hover:text-pink">{title}</h3>
        <p className="text-white transition-colors duration-300">{description}</p>
      </div>
    </div>
  </Link>
);