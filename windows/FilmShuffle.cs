using System;
using System.Collections.Generic;
using System.Linq;

sealed class FilmShuffle {
    readonly Random random=new Random();
    List<Film> remaining=new List<Film>();
    string signature,last,before;

    public void Started(Film film) {before=last;last=film.scene;}
    bool Allowed(Film f) => f.scene!=last && f.scene!=before;

    public Film Draw(Film[] films) {
        string key=string.Join(",",films.Select(f=>f.sha256+":"+f.scene));
        if(key!=signature || !remaining.Any(Allowed)){
            signature=key;
            remaining=films.ToList();
        }
        // Mirror site/shuffle.js. Reserve enough slots to separate later takes.
        var counts=remaining.GroupBy(f=>f.scene).ToDictionary(g=>g.Key,g=>g.Count());
        var eligible=remaining.Where(Allowed).ToList();
        var pool=eligible.Where(f=>{
            int max=0,ties=0;
            foreach(var pair in counts){
                int left=pair.Value-(pair.Key==f.scene?1:0);
                if(left>max){max=left;ties=0;}
                if(left==max)ties++;
                int delay=pair.Key==f.scene?2:pair.Key==last?1:0;
                if(delay+3*(left-1)>=remaining.Count-1)return false;
            }
            return 3*(max-1)+ties<=remaining.Count-1;
        }).ToList();
        if(pool.Count==0)pool=eligible;
        var pick=pool[random.Next(pool.Count)];
        remaining.Remove(pick);
        return pick;
    }

    public static void Test(Film[] films){
        var shuffle=new FilmShuffle();
        string a=null,b=null;
        for(int i=0;i<1000;i++){
            var seen=new HashSet<string>();
            foreach(var unused in films){
                var f=shuffle.Draw(films);
                if(f.scene==a || f.scene==b || !seen.Add(f.sha256))throw new Exception("Repeated film or scene");
                shuffle.Started(f);
                b=a;a=f.scene;
            }
        }
    }
}
