# Context

I just added the function to recommend influencers for a brand/product. See [PRPs\influencer-recommendation-engine.md] for more information about this feature.

I now want to create the outreach function to influencers. This is the intended user flow:

1. Businesses will get search for/get recommended influencers. They can send an outreach message which will sent to influencers in our platform. At the same time, the outreach request will also be recorded in the business's crm dashboard for that brand/product.

2. Influencers will be notified of the new outreach in the app itself. The outreach record will also appear in the influencer's crm dashboard.

3. Influencers can choose to accept/reject the outrach proposal.

4. Businesses will be notified of the update to their outreach request in the app iteself and it will be reflected in the business' crm dashboard.

# Task

Create an initial prompt that can be fed into the [prp-prompts\generate-prp.md] file to generate a product requirement prompt for this feature. Save it in a new file under [initial-prompts].

# Other considerations

Make sure to follow the structure,, format and depth of content with reference to the other files in [initial-prompts]
