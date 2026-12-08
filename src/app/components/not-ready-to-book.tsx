import { FormattedWpPost } from "@/types/post";
import Link from "next/link"
import { optimizedUrl } from "@/lib/wp-media";

interface NotReadyToBookTitles {
    title: string;
    content?: string;
    featured_media?: number;
}


export default function NotReadyToBook({ titles, posts }: { titles: NotReadyToBookTitles, posts: FormattedWpPost[] }) {
    // console.log({ citySlugs: posts.map(post => post.city_slug) })
    
    return (
        <section className="home-fifth-section not-ready-to-book" >
            <div className="title-section">
                <h4>{titles.title}</h4>
                {titles.content &&
                    <div className="subtitle" dangerouslySetInnerHTML={{ __html: titles.content }}></div>
                }
            </div>
            <div className="preview-wrapper">
                {posts.map((post, i) => {
                    // Validar city_slug antes de generar la URL
                    const citySlug = post.city_slug && post.city_slug !== 'undefined' ? post.city_slug : null;
                    const href = citySlug ? `/travel-guide/${citySlug}/${post.slug}/` : `/travel-guide/`;

                    return (
                        <Link className="preview-item" key={post.image.img + i} href={href}>
                            <div className="preview-image-container">
                                <img src={optimizedUrl(post.image.img, 640)} width={post.image.width} height={post.image.height} alt={post.image.alt} loading="lazy" />
                                {post.city &&
                                    <p className="preview-city">{post.city}</p>
                                }
                            </div>
                            <div className="preview-data">
                                <span className="preview-key">{post.key}</span>
                                <h3 dangerouslySetInnerHTML={{ __html: post.title.rendered }}></h3>
                                <div className="preview-author">
                                    <span>By:</span> {post.author_name.name}
                                </div>
                            </div>
                        </Link>
                    )
                })}
            </div>
            <Link href="/travel-guide/" className="preview-read-all">Read The Travel Guide</Link>
        </section>
    )
}