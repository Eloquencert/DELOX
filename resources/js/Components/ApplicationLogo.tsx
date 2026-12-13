import deloxLogo from '../../image/DELOX.png';
import deloxWhiteLogo from '../../image/DELOX_white.png';
import { ImgHTMLAttributes } from 'react';

export default function ApplicationLogo({
    alt = 'delox',
    className = '',
    ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
    return (
        <span
            className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
        >
            <img
                {...props}
                src={deloxLogo}
                alt={alt}
                className="h-[300%] w-auto max-w-none object-contain dark:hidden"
            />
            <img
                {...props}
                src={deloxWhiteLogo}
                alt=""
                aria-hidden="true"
                className="hidden h-[300%] w-auto max-w-none object-contain dark:block"
            />
        </span>
    );
}
