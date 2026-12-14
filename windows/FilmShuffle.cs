using System;
using System.Collections.Generic;
using System.Linq;

sealed class FilmShuffle {
    readonly Random random=new Random();
    readonly HashSet<string> drawn=new HashSet<string>();
    string last,before;

    public void Started(Film film) {before=last;last=film.sha256;}

    public Film Draw(Film[] films) {
        var allowed=films.Where(f=>f.sha256!=last && f.sha256!=before).ToList();
        var pool=allowed.Where(f=>!drawn.Contains(f.sha256)).ToList();
        if(pool.Count==0){
            drawn.Clear();
            pool=allowed;
        }
        var pick=pool[random.Next(pool.Count)];
        drawn.Add(pick.sha256);
        return pick;
    }

    public static void Test(Film[] films){
        var shuffle=new FilmShuffle();
        string a=null,b=null;
        for(int i=0;i<1000;i++){
            var seen=new HashSet<string>();
            foreach(var unused in films){
                var f=shuffle.Draw(films);
                if(f.sha256==a || f.sha256==b || !seen.Add(f.sha256))throw new Exception("Repeated film");
                shuffle.Started(f);
                b=a;a=f.sha256;
            }
        }
    }
}
